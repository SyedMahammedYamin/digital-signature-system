from sqlalchemy import Column, Integer, Float, String, ForeignKey
from sqlalchemy.orm import relationship
from backend.database import Base
class Signature(Base):
    __tablename__ = "signatures"
    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("documents.id"))
    user_id = Column(Integer, ForeignKey("users.id"))
    signer_email = Column(String, nullable=True)
    public_token = Column(String, nullable=True)
    x = Column(Float, nullable=True)
    y = Column(Float, nullable=True)
    page = Column(Integer, nullable=True)
    status = Column(String, default="PENDING")
    rejection_reason = Column(String, nullable=True)
    document = relationship("Document")
    signature_text = Column(String, nullable=True)
    user = relationship("User")