// src/pages/PublicSign.jsx
import { useParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import api from "../api/axios";
import axios from "axios";

// worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

const PREVIEW_WIDTH = 1000;
const PREVIEW_HEIGHT = 800;

export default function PublicSign() {
  const { token } = useParams();
  const [meta, setMeta] = useState(null);
  const [pdfData, setPdfData] = useState(null);
  const wrapperRef = useRef(null);
  const boxRef = useRef(null);
  const rafRef = useRef(null);
  const dragRef = useRef({ dragging: false, offsetX: 0, offsetY: 0, pointerId: null });

  const [boxPos, setBoxPos] = useState({ left: 16, top: 16 });
  const [text, setText] = useState("Signer");

  const [pageCanvasRect, setPageCanvasRect] = useState(null);
  const [pageOriginalSize, setPageOriginalSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    api.get(`/signatures/public/${token}`)
      .then((res) => {
        setMeta(res.data);
        // load pdf bytes
        return api.get(`/docs/${res.data.document_id}`);
      })
      .then((r) => {
        const url = `http://127.0.0.1:8000/uploads/original/${r.data.filename}`;
        return axios.get(url, { responseType: "arraybuffer" });
      })
      .then((res) => setPdfData(res.data))
      .catch((e) => {
        console.error(e);
        alert("Invalid or expired signing link or failed to load preview");
      });
  }, [token]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const onHandlePointerDown = (ev) => {
    if (ev.button && ev.button !== 0) return;
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    ev.preventDefault();
    try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch (e) {}
    const wrapperRect = wrapper.getBoundingClientRect();
    const pointerX = ev.clientX;
    const pointerY = ev.clientY;
    const offsetX = pointerX - (wrapperRect.left + boxPos.left);
    const offsetY = pointerY - (wrapperRect.top + boxPos.top);
    dragRef.current = { dragging: true, offsetX, offsetY, pointerId: ev.pointerId };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
  };

  const onPointerMove = (ev) => {
    if (!dragRef.current.dragging) return;
    if (dragRef.current.pointerId != null && ev.pointerId !== dragRef.current.pointerId) return;
    ev.preventDefault();
    const wrapper = wrapperRef.current;
    const box = boxRef.current;
    if (!wrapper || !box) return;
    const wrapperRect = wrapper.getBoundingClientRect();
    let newLeft = ev.clientX - wrapperRect.left - dragRef.current.offsetX;
    let newTop = ev.clientY - wrapperRect.top - dragRef.current.offsetY;
    const maxLeft = Math.max(0, wrapperRect.width - (box.offsetWidth || 220));
    const maxTop = Math.max(0, wrapperRect.height - (box.offsetHeight || 60));
    newLeft = Math.max(0, Math.min(newLeft, maxLeft));
    newTop = Math.max(0, Math.min(newTop, maxTop));
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => setBoxPos({ left: newLeft, top: newTop }));
  };

  const onPointerUp = (ev) => {
    if (!dragRef.current.dragging) return;
    ev.preventDefault();
    try { ev.currentTarget.releasePointerCapture(ev.pointerId); } catch (e) {}
    dragRef.current.dragging = false;
    dragRef.current.pointerId = null;
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
    // measure page canvas
    requestAnimationFrame(() => {
      const wrapper = wrapperRef.current;
      if (!wrapper) return;
      const canvas = wrapper.querySelector("canvas");
      if (canvas) setPageCanvasRect(canvas.getBoundingClientRect());
      else setPageCanvasRect(wrapper.getBoundingClientRect());
    });
  };

  const onPageLoadSuccess = (page) => {
    try {
      const viewport = page.getViewport({ scale: 1 });
      setPageOriginalSize({ width: viewport.width, height: viewport.height });
    } catch (e) { }
    requestAnimationFrame(() => {
      const wrapper = wrapperRef.current;
      if (!wrapper) return;
      const canvas = wrapper.querySelector("canvas");
      if (canvas) setPageCanvasRect(canvas.getBoundingClientRect());
      else setPageCanvasRect(wrapper.getBoundingClientRect());
    });
  };

  const computeNormalized = () => {
    const canvasRect = pageCanvasRect;
    const box = boxRef.current;
    if (!canvasRect || !box) return null;
    const boxRect = box.getBoundingClientRect();
    const centerX = (boxRect.left + boxRect.right) / 2;
    const centerY = (boxRect.top + boxRect.bottom) / 2;
    const relX = centerX - canvasRect.left;
    const relY = centerY - canvasRect.top;
    const normX = Math.max(0, Math.min(relX / canvasRect.width, 1));
    const normY = Math.max(0, Math.min(relY / canvasRect.height, 1));
    return { normX, normY };
  };

  const sign = async () => {
    const n = computeNormalized();
    if (!n) return alert("Place the box onto the PDF first.");
    try {
      await api.post(`/signatures/public/sign/${token}`, null, {
        params: {
          x: n.normX,
          y: n.normY,
          page: 1,
          signature_text: text
        }
      });
      alert("Signed successfully");
    } catch (err) {
      console.error(err);
      alert("Sign failed");
    }
  };

  if (!meta) return null;

  return (
    <div className="h-screen flex items-center justify-center">
      <div className="bg-white p-6 rounded shadow max-w-[1100px]">
        <div className="mb-4">Signing: {meta?.document_id} for {meta?.signer_email}</div>

        <div className="relative" style={{ width: PREVIEW_WIDTH }}>
          <div ref={boxRef} style={{ position: "absolute", left: 0, top: 0, transform: `translate3d(${boxPos.left}px, ${boxPos.top}px, 0)`, zIndex: 80, minWidth: 220, padding: "6px 10px", background: "rgba(255,255,255,0.85)", border: "1px dashed rgba(0,0,0,0.15)", borderRadius: 8, display: "flex", alignItems: "center", gap: 8 }}>
            <input value={text} onChange={(e) => setText(e.target.value)} style={{ background: "transparent", border: "none", outline: "none", fontSize: 18, color: "#000", width: 160 }} />
            <div onPointerDown={onHandlePointerDown} style={{ padding: "6px 8px", background: "rgba(0,0,0,0.06)", borderRadius: 6, fontSize: 14, cursor: "grab", userSelect: "none" }}>≡</div>
          </div>

          <div ref={wrapperRef} style={{ width: "100%", height: PREVIEW_HEIGHT, border: "1px solid #e5e7eb", overflow: "hidden", position: "relative", marginTop: 20 }}>
            {pdfData ? (
              <Document file={pdfData} onLoadError={(e) => { console.error("Document load error:", e); alert("Failed to load PDF file."); }} >
                <Page pageNumber={1} width={PREVIEW_WIDTH} onLoadSuccess={onPageLoadSuccess} />
              </Document>
            ) : (
              <div className="p-6">Loading preview…</div>
            )}
          </div>
        </div>

        <div className="mt-3 flex gap-3">
          <button onClick={sign} className="bg-green-600 text-white px-6 py-3 rounded">Sign</button>
        </div>
      </div>
    </div>
  );
}