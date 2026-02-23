from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.document import Document
from backend.schemas.document import DocumentResponse
from backend.middleware.auth import get_current_user
from backend.models.user import User
from backend.utils.file_handler import save_pdf
from fastapi import Request
from backend.services.audit_service import log_action
router = APIRouter()
@router.post("/upload", response_model=DocumentResponse)
def upload_document(
    request: Request,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        file_path, filename = save_pdf(file)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    document = Document(
        filename=filename,
        file_path=file_path,
        owner_id=current_user.id
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    log_action(
        db=db,
        document_id=document.id,
        user_id=current_user.id,
        action="DOCUMENT_UPLOADED",
        ip_address=request.client.host
    )
    return document
@router.get("/", response_model=list[DocumentResponse])
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    documents = db.query(Document).filter(
        Document.owner_id == current_user.id
    ).all()
    return documents
@router.get("/{doc_id}", response_model=DocumentResponse)
def get_document(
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
    return document
from fastapi.responses import FileResponse
@router.get("/download/{doc_id}")
def download_signed_document(
    doc_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = db.query(Document).filter(
        Document.id == doc_id,
        Document.owner_id == current_user.id
    ).first()
    if not document or not document.signed_file_path:
        raise HTTPException(status_code=404, detail="Signed document not found")
    return FileResponse(
        document.signed_file_path,
        media_type="application/pdf",
        filename="signed_document.pdf"
    )