import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Upload from "./pages/Upload";
import Viewer from "./pages/Viewer";
import Audit from "./pages/Audit";
import PublicSign from "./pages/PublicSign";
import ProtectedRoute from "./components/ProtectedRoute";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/upload" element={<ProtectedRoute><Upload /></ProtectedRoute>} />
        <Route path="/viewer/:id" element={<ProtectedRoute><Viewer /></ProtectedRoute>} />
        <Route path="/audit/:id" element={<ProtectedRoute><Audit /></ProtectedRoute>} />
        <Route path="/public/:token" element={<PublicSign />} />
      </Routes>
    </BrowserRouter>
  );
}