# inside backend/routers/signatures.py (replace the create_signature implementation)
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.middleware.auth import get_current_user
from backend.models.user import User
from backend.models.signature import Signature
from backend.models.document import Document
from backend.schemas.signature import SignatureCreate, SignatureResponse
from backend.services.audit_service import log_action
from backend.services.pdf_service import generate_signed_pdf
router = APIRouter()
@router.post("/", response_model=SignatureResponse)
def create_signature(
    payload: SignatureCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Creates a signature row. Expects payload.x / payload.y normalized (0..1).
    By default we mark owner-created signatures as SIGNED (MVP behavior).
    """
    document = db.query(Document).filter(
        Document.id == payload.document_id,
        Document.owner_id == current_user.id
    ).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    # status: owner saves -> SIGNED (so finalize will include it). You can change to "PENDING" if you prefer.
    status = "SIGNED" if current_user.id == document.owner_id else "PENDING"

    signature = Signature(
        document_id=payload.document_id,
        user_id=current_user.id,
        x=payload.x,
        y=payload.y,
        page=payload.page,
        status=status,
        signature_text=payload.signature_text  # may be None
    )
    db.add(signature)
    db.commit()
    db.refresh(signature)

    log_action(
        db=db,
        document_id=document.id,
        user_id=current_user.id,
        action="SIGNATURE_PLACED" if status == "PENDING" else "SIGNATURE_PLACED_AND_SIGNED",
        ip_address=request.client.host
    )
    return signature
@router.get("/{doc_id}", response_model=list[SignatureResponse])
def list_signatures(
    doc_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = db.query(Document).filter(
        Document.id == doc_id,
        Document.owner_id == current_user.id
    ).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    signatures = db.query(Signature).filter(
        Signature.document_id == doc_id
    ).all()
    return signatures

@router.post("/finalize/{doc_id}")
def finalize_document(
    doc_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Simplified Finalize:
    - Allows finalize if at least one signature exists
    - Ignores pending signatures
    - Generates signed PDF with signed signatures only
    """

    document = db.query(Document).filter(
        Document.id == doc_id,
        Document.owner_id == current_user.id
    ).first()

    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    # Get only SIGNED signatures
    signed_signatures = db.query(Signature).filter(
        Signature.document_id == doc_id,
        Signature.status == "SIGNED"
    ).all()

    if not signed_signatures:
        raise HTTPException(
            status_code=400,
            detail="At least one signed signature is required to finalize"
        )

    # Generate PDF using only signed signatures
    signed_path = generate_signed_pdf(document, signed_signatures)

    document.signed_file_path = signed_path
    document.status = "SIGNED"

    db.commit()

    log_action(
        db=db,
        document_id=document.id,
        user_id=current_user.id,
        action="DOCUMENT_FINALIZED",
        ip_address=request.client.host
    )

    return {
        "message": "Document finalized successfully",
        "document_id": document.id,
        "signed_file_path": signed_path
    }
@router.post("/generate-link/{doc_id}")
def generate_signing_link(
    doc_id: int,
    signer_email: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Creates a public signing request entry (Signature row) with a unique public_token.
    The public signer will use the public endpoints to set their x,y,page and mark
    their signature as SIGNED. Important: this endpoint does NOT finalize the document.
    """
    document = db.query(Document).filter(
        Document.id == doc_id,
        Document.owner_id == current_user.id
    ).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    # create a signing token and signature row
    from backend.utils.security import create_signing_token
    token = create_signing_token({
        "document_id": doc_id,
        "signer_email": signer_email
    })

    # ensure uniqueness of public_token (simple approach: store token directly)
    signature = Signature(
        document_id=doc_id,
        signer_email=signer_email,
        public_token=token,
        status="PENDING"
    )
    db.add(signature)
    db.commit()
    db.refresh(signature)

    log_action(
        db=db,
        document_id=doc_id,
        user_id=current_user.id,
        action="PUBLIC_SIGN_LINK_CREATED",
        ip_address=request.client.host
    )

    public_url = f"http://localhost:8000/api/signatures/public/{token}"
    return {"signing_url": public_url, "signature_id": signature.id}

@router.get("/public/{token}")
def validate_signing_link(token: str, db: Session = Depends(get_db)):
    """
    Validate public signing token and return basic meta.
    """
    from backend.utils.security import decode_access_token
    try:
        payload = decode_access_token(token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired link")

    document_id = payload.get("document_id")
    signer_email = payload.get("signer_email")
    signature = db.query(Signature).filter(
        Signature.public_token == token
    ).first()
    if not signature:
        raise HTTPException(status_code=404, detail="Signing request not found")
    return {
        "message": "Valid signing link",
        "document_id": document_id,
        "signer_email": signer_email,
        "signature_id": signature.id,
        "status": signature.status
    }
@router.post("/public/sign/{token}")
def public_sign_document(
    token: str,
    x: float,
    y: float,
    page: int,
       # accept signature_text from public signer
    request: Request,
    signature_text: str | None = None,
    db: Session = Depends(get_db)
):
    from backend.utils.security import decode_access_token
    try:
        payload = decode_access_token(token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired link")

    signature = db.query(Signature).filter(
        Signature.public_token == token
    ).first()
    if not signature:
        raise HTTPException(status_code=404, detail="Signing request not found")

    if signature.status != "PENDING":
        raise HTTPException(status_code=400, detail="Signing request already processed")

    # update signature details; backend expects normalized coords (0..1)
    signature.x = x
    signature.y = y
    signature.page = page
    # set text if provided
    if signature_text:
        signature.signature_text = signature_text

    signature.status = "SIGNED"
    db.commit()
    db.refresh(signature)

    log_action(
        db=db,
        document_id=signature.document_id,
        user_id=None,
        action="PUBLIC_SIGNATURE_COMPLETED",
        ip_address=request.client.host
    )

    return {"message": "Signature recorded. Document will be finalized by owner when all signers are done."}
@router.post("/reject/{signature_id}")
def reject_signature(
    signature_id: int,
    reason: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    signature = db.query(Signature).filter(
        Signature.id == signature_id,
        Signature.user_id == current_user.id
    ).first()
    if not signature:
        raise HTTPException(status_code=404, detail="Signature not found")

    signature.status = "REJECTED"
    signature.rejection_reason = reason

    # Update document status to REJECTED
    document = db.query(Document).filter(
        Document.id == signature.document_id
    ).first()
    if document:
        document.status = "REJECTED"

    db.commit()

    log_action(
        db=db,
        document_id=document.id if document else None,
        user_id=current_user.id,
        action="SIGNATURE_REJECTED",
        ip_address=request.client.host
    )
    return {"message": "Signature rejected"}