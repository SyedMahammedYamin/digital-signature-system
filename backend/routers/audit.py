from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.middleware.auth import get_current_user
from backend.models.user import User
from backend.models.document import Document
from backend.models.audit import AuditLog
router = APIRouter()
@router.get("/{doc_id}")
def get_audit_logs(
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
    logs = db.query(AuditLog).filter(
        AuditLog.document_id == doc_id
    ).all()
    return logs