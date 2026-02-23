// src/pages/Viewer.jsx
import { useParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import api from "../api/axios";
import Layout from "../components/Layout";

const PREVIEW_WIDTH = 1000;
const PREVIEW_HEIGHT = 800;

export default function Viewer() {
  const { id } = useParams();
  const [doc, setDoc] = useState(null);
  const [text, setText] = useState("Sign Here");
  const [boxPos, setBoxPos] = useState({ left: 50, top: 50 });
  const [coords, setCoords] = useState(null); // { normX, normY }
  const wrapperRef = useRef(null);
  const boxRef = useRef(null);
  const dragRef = useRef({ dragging: false, offsetX: 0, offsetY: 0 });

  useEffect(() => {
    api.get(`/docs/${id}`).then((r) => setDoc(r.data)).catch(console.error);
  }, [id]);

  const onPointerDown = (e) => {
    e.preventDefault();
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const rect = wrapper.getBoundingClientRect();

    dragRef.current.dragging = true;
    dragRef.current.offsetX = e.clientX - (rect.left + boxPos.left);
    dragRef.current.offsetY = e.clientY - (rect.top + boxPos.top);

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  const onPointerMove = (e) => {
    if (!dragRef.current.dragging) return;
    const wrapper = wrapperRef.current;
    const rect = wrapper.getBoundingClientRect();

    let newLeft = e.clientX - rect.left - dragRef.current.offsetX;
    let newTop = e.clientY - rect.top - dragRef.current.offsetY;

    // clamp inside wrapper
    newLeft = Math.max(0, Math.min(newLeft, rect.width - (boxRef.current?.offsetWidth || 220)));
    newTop = Math.max(0, Math.min(newTop, rect.height - (boxRef.current?.offsetHeight || 40)));

    setBoxPos({ left: newLeft, top: newTop });
  };

  const onPointerUp = () => {
    dragRef.current.dragging = false;
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    computeCoords();
  };

  // IMPORTANT: compute center of the visible box relative to the PDF viewer (iframe wrapper)
const computeCoords = () => {
  const wrapper = wrapperRef.current;
  const box = boxRef.current;
  if (!wrapper || !box) return;

  const wrapperRect = wrapper.getBoundingClientRect();
  const boxRect = box.getBoundingClientRect();

  // center of signature box
  const centerX = (boxRect.left + boxRect.right) / 2;
  const centerY = (boxRect.top + boxRect.bottom) / 2;

  const relX = centerX - wrapperRect.left;
  const relY = centerY - wrapperRect.top;

  // 🔥 CRITICAL FIX
  // Use iframe client height (actual rendered page height)
  const iframe = wrapper.querySelector("iframe");
  const actualWidth = iframe.clientWidth;
  const actualHeight = iframe.clientHeight;

  const normX = relX / actualWidth;
  const normY = relY / actualHeight;

  setCoords({
    normX: Math.max(0, Math.min(normX, 1)),
    normY: Math.max(0, Math.min(normY, 1)),
  });
};

  const saveSignature = async () => {
    if (!coords) return alert("Place signature box first");

    try {
      await api.post("/signatures", {
        document_id: Number(id),
        x: coords.normX,    // normalized center x (0..1)
        y: coords.normY,    // normalized center y (0..1)
        page: 1,
        signature_text: text
      });
      alert("Saved");
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.detail || "Save failed — see console.");
    }
  };

  const finalize = async () => {
    try {
      await api.post(`/signatures/finalize/${id}`);
      alert("Finalized");
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.detail || "Finalize failed — see console.");
    }
  };

  const download = async () => {
    try {
      const res = await api.get(`/docs/download/${id}`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = "signed_document.pdf";
      a.click();
    } catch (err) {
      console.error(err);
      alert("Download failed — see console.");
    }
  };

  if (!doc) return <Layout><div className="p-6">Loading...</div></Layout>;

  return (
    <Layout>
      <div className="p-4 bg-white rounded shadow max-w-[1100px] mx-auto">
        <div className="flex gap-3 mb-4">
          <input value={text} onChange={(e) => setText(e.target.value)} className="border px-3 py-2 rounded" />
          <button onClick={saveSignature} className="bg-green-600 text-white px-4 py-2 rounded">Save</button>
          <button onClick={finalize} className="bg-purple-600 text-white px-4 py-2 rounded">Finalize</button>
          <button onClick={download} className="bg-black text-white px-4 py-2 rounded">Download</button>
        </div>

        <div ref={wrapperRef} style={{ width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT, position: "relative", border: "1px solid #ddd", overflow: "hidden" }}>
          <iframe
            src={`http://127.0.0.1:8000/uploads/original/${doc.filename}`}
            width="100%"
            height="100%"
            style={{ border: "none" }}
            title="pdf-preview"
          />

          <div
            ref={boxRef}
            onPointerDown={onPointerDown}
            style={{
              position: "absolute",
              left: boxPos.left,
              top: boxPos.top,
              padding: "6px 12px",
              background: "white",
              border: "1px dashed #333",
              cursor: "grab",
              userSelect: "none"
            }}
          >
            {text}
          </div>
        </div>
      </div>
    </Layout>
  );
}