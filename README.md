Digital Signature System

A full-stack web application that allows users to:

Upload PDF documents

Place a draggable signature text on the PDF preview

Save signature position

Finalize document

Download the signed PDF with accurate placement

🚀 Tech Stack
Frontend

React (Vite)

Axios

CSS

Backend

FastAPI

SQLAlchemy

PyMuPDF (fitz)


📁 Project Structure
digital-signature-system/
│
├── backend/
│   ├── main.py
│   ├── models/
│   ├── routes/
│   ├── services/
│   └── uploads/
|   |__utils/
|   |__middleware/
|   |__schemas/
|   |__config.py
|   |__database.py
|   |_ __int__.py
│
└── pdf-sign-frontend/
    ├── src/
    ├── package.json
    └── vite.config.js
⚙️ Setup Instructions
1️⃣ Backend Setup (FastAPI)
Step 1: Create virtual environment
cd backend
python -m venv venv
venv\Scripts\activate   # Windows
# source venv/bin/activate  # Linux/Mac
Step 2: Install dependencies
pip install -r requirements.txt

If requirements file missing:

pip install fastapi uvicorn sqlalchemy pymupdf python-multipart
Step 3: Run backend server
uvicorn backend.main:app --reload

Backend runs at:

http://127.0.0.1:8000

Swagger docs:

http://127.0.0.1:8000/docs
2️⃣ Frontend Setup (React + Vite)
cd pdf-sign-frontend
npm install
npm run dev

Frontend runs at:

http://localhost:5173
📌 How It Works
1. Upload PDF

User uploads a PDF document.

2. Preview

The PDF is displayed inside an iframe.

3. Place Signature

User drags a signature text box to desired location.

The system:

Calculates box center

Normalizes coordinates (0 → 1)

Saves relative position to database

4. Finalize

Backend:

Opens PDF using PyMuPDF

Converts normalized coordinates to actual PDF page dimensions

Inserts text centered at exact position

Saves new signed PDF

5. Download

User downloads the signed document.

📐 Coordinate System Logic

To ensure precise placement:

Frontend:

Normalized X = centerX / iframeWidth
Normalized Y = centerY / iframeHeight

Backend:

PDF_X = normalizedX * page_width
PDF_Y = normalizedY * page_height

Text is inserted centered at (PDF_X, PDF_Y).

This ensures consistent and accurate placement.

📂 Upload Directories

The backend uses:

uploads/original/   → original PDFs
uploads/signed/     → signed PDFs

Make sure these folders exist.

🧪 API Endpoints
Method	Endpoint	Description
POST	/docs	Upload PDF
GET	/docs/{id}	Get document
POST	/signatures	Save signature
POST	/signatures/finalize/{id}	Finalize document
GET	/docs/download/{id}	Download signed PDF
🛠 Common Issues
1. PDF preview not loading

Ensure backend static files are mounted:

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
2. Signature shifted in final PDF

Check:

Browser zoom = 100%

Coordinates saved as normalized center

No Y-axis inversion in backend

3. CORS error

Add this in backend:

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
🔐 Future Improvements

Image-based signature

Multiple signatures

Multi-page support

Authentication system

Drag-to-resize signature box

Digital certificate signing (cryptographic)

🧾 Example Flow

Upload certificate.pdf

Drag "John Doe" near signature area

Click Save

Click Finalize

Download signed_certificate.pdf