import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import Sites from "./pages/Sites";
import Equipements from "./pages/Equipements";
import Rectifs from "./pages/Rectifs";
import Dashboard from "./pages/Dashboard";
import Notifications from "./pages/Notifications";
import Home from "./pages/Home";
import Messagerie from "./pages/Messagerie";
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem("access_token");
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route
        path="/home"
        element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        }
      />
      <Route
        path="/sites"
        element={
          <ProtectedRoute>
            <Sites />
          </ProtectedRoute>
        }
      />

      <Route
        path="/equipements"
        element={
          <ProtectedRoute>
            <Equipements />
          </ProtectedRoute>
        }
      />

     <Route
  path="/notifications"
  element={
    <ProtectedRoute>
      <Notifications />
    </ProtectedRoute>
  }
/>

<Route
  path="/messagerie"
  element={
    <ProtectedRoute>
      <Messagerie />
    </ProtectedRoute>
  }
/>

      <Route
        path="/rectifs"
        element={
          <ProtectedRoute>
            <Rectifs />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}