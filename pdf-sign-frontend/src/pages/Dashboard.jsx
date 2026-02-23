import { useEffect, useState } from "react";
import api from "../api/axios";
import Layout from "../components/Layout";
import { Link } from "react-router-dom";

export default function Dashboard() {
  const [docs, setDocs] = useState([]);

  useEffect(() => {
    api.get("/docs")
      .then((res) => setDocs(res.data))
      .catch((e) => {
        console.error(e);
        setDocs([]);
      });
  }, []);

  return (
    <Layout>
      <div className="grid gap-4">
        {docs.map((doc) => (
          <div key={doc.id} className="bg-white p-4 rounded shadow flex justify-between">
            <div>
              <h2 className="font-semibold">{doc.filename}</h2>
              <p className="text-sm text-gray-500">Status: {doc.status}</p>
            </div>
            <div className="space-x-3 flex items-center">
              <Link to={`/viewer/${doc.id}`} className="text-blue-600">Open</Link> |
              <Link to={`/audit/${doc.id}`} className="text-purple-600"> Audit</Link>
            </div>
          </div>
        ))}
      </div>
    </Layout>
  );
}