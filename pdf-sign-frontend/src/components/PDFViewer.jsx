import { Document, Page } from "react-pdf";
import { useState } from "react";
export default function PDFViewer({ file }) {
  const [numPages, setNumPages] = useState(null);
  return (
    <Document file={file} onLoadSuccess={({ numPages }) => setNumPages(numPages)}>
      {Array.from(new Array(numPages), (el, index) => (
        <Page key={index} pageNumber={index + 1} />
      ))}
    </Document>
  );
}