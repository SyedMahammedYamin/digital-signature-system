from pydantic import BaseModel
class SignatureCreate(BaseModel):
    document_id: int
    x: float
    y: float
    page: int
    signature_text: str | None = None
class SignatureResponse(BaseModel):
    id: int
    document_id: int
    x: float
    y: float
    page: int
    status: str
    signature_text: str | None
    class Config:
        from_attributes = True