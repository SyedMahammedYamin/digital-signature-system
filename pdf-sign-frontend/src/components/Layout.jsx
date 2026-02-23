import { Link } from "react-router-dom";
export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow p-4 flex justify-between">
        <h1 className="font-bold text-lg">PDF Sign System</h1>
        <div className="space-x-4">
          <Link to="/dashboard">Dashboard</Link> | 
          <Link to="/upload"> Upload</Link>
        </div>
      </nav>
      <div className="p-6">{children}</div>
    </div>
  );
}