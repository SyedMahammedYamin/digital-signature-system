# backend/services/pdf_service.py
import fitz  # PyMuPDF
import os
from datetime import datetime
from typing import List
from backend.models.document import Document
from backend.models.signature import Signature

SIGNED_DIR = "uploads/signed"
os.makedirs(SIGNED_DIR, exist_ok=True)

def generate_signed_pdf(document: Document, signatures: List[Signature]):
    """
    Place text signatures exactly at the normalized center (sig.x, sig.y).
    Assumes sig.x and sig.y are normalized center coordinates in [0,1].
    No Y-inversion. Coordinates use PDF page units (points).
    """
    pdf = fitz.open(document.file_path)

    for sig in signatures:
        page_index = max(0, min(sig.page - 1, len(pdf) - 1))
        page = pdf[page_index]

        page_w = page.rect.width
        page_h = page.rect.height

        # normalized center (0..1) from frontend
        nx = float(sig.x or 0.0)
        ny = float(sig.y or 0.0)

        # Map to PDF coordinates (page units)
        cx = nx * page_w
        cy = ny * page_h

        text = (sig.signature_text or "").strip() or "Signature"

        fontsize = 14

        # measure approximate text width using PyMuPDF helper
        try:
            text_width = fitz.get_text_length(text, fontsize=fontsize)
        except Exception:
            # fallback approximate: char count * avg width
            text_width = max(10, len(text) * (fontsize * 0.6))

        box_w = text_width + 16  # padding
        box_h = fontsize + 12     # padding

        # position rect so that text box is centered at (cx, cy)
        x0 = cx - (box_w / 2)
        y0 = cy - (box_h / 2)
        x1 = x0 + box_w
        y1 = y0 + box_h

        rect = fitz.Rect(x0, y0, x1, y1)

        # insert_textbox will center text when align=1
        page.insert_textbox(rect, text, fontsize=fontsize, align=1)

    signed_filename = f"signed_{document.id}_{int(datetime.utcnow().timestamp())}.pdf"
    signed_path = os.path.join(SIGNED_DIR, signed_filename)

    pdf.save(signed_path)
    pdf.close()
    return signed_path