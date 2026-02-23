# backend/utils/security.py
from backend.config import JWT_SECRET, JWT_ALGORITHM
from datetime import datetime, timedelta,timezone
import jwt
from pwdlib import PasswordHash
password_hash=PasswordHash.recommended()
def hash_password(password: str):
    return password_hash.hash(password)
def verify_password(password, hashed):
    return password_hash.verify(password, hashed)
def create_access_token(data: dict, expires_delta: timedelta| None = None):
    to_encode= data.copy()
    if expires_delta:
        expire= datetime.now(timezone.utc)+ expires_delta
    else:
        expire=datetime.now(timezone.utc)+timedelta(minutes=15)
    to_encode.update({"exp":expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return encoded_jwt
def decode_access_token(token: str):
    return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
def create_signing_token(data: dict, expires_minutes: int = 60):
    from datetime import datetime, timedelta
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=expires_minutes)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)