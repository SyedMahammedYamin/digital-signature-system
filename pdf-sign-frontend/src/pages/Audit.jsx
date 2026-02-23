import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../api/axios";
import Layout from "../components/Layout";

export default function Audit() {
  const { id } = useParams();
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    api.get(`/audit/${id}`)
      .then((res) => setLogs(res.data || []))
      .catch((e) => {
        console.error(e);
        setLogs([]);
      });
  }, [id]);

  return (
    <Layout>
      <div className="bg-white p-6 rounded shadow">
        {logs.length === 0 && <div className="text-sm text-gray-500">No audit logs</div>}
        {logs.map((log) => (
          <div key={log.id} className="border-b py-2">
            <div className="font-medium">{log.action}</div>
            <div className="text-xs text-gray-500">{log.ip_address} — {new Date(log.timestamp).toLocaleString()}</div>
          </div>
        ))}
      </div>
    </Layout>
  );
}