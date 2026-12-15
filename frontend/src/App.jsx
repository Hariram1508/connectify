import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Chat from "./pages/Chat";

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to="/chat" replace /> : children;
}

export default function App() {
  return <Routes>
    <Route path="/" element={<Navigate to="/chat" replace/>}/>
    <Route path="/login" element={<PublicRoute><Login/></PublicRoute>}/>
    <Route path="/register" element={<PublicRoute><Register/></PublicRoute>}/>
    <Route path="/chat" element={<ProtectedRoute><Chat/></ProtectedRoute>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>;
}
