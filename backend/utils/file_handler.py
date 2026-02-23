import os
import shutil
from uuid import uuid4
UPLOAD_DIR = "uploads/original"
def save_pdf(file):
    if not file.filename.endswith(".pdf"):
        raise ValueError("Only PDF files allowed")
    unique_filename = f"{uuid4()}_{file.filename}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    return file_path, unique_filename