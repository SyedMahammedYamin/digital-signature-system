from backend.models.audit import AuditLog
from sqlalchemy.orm import Session
def log_action(
    db: Session,
    document_id: int,
    user_id: int,
    action: str,
    ip_address: str = None
):
    audit = AuditLog(
        document_id=document_id,
        user_id=user_id,
        action=action,
        ip_address=ip_address
    )
    db.add(audit)
    db.commit()