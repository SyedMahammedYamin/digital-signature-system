# backend/schemas/user.py
from pydantic import BaseModel#, EmailStr
class UserCreate(BaseModel):
    name: str
    email: str#EmailStr
    password: str
class UserLogin(BaseModel):
    email: str#EmailStr
    password: str
class UserResponse(BaseModel):
    id: int
    name: str
    email: str#EmailStr
    class Config:
        from_attributes = True