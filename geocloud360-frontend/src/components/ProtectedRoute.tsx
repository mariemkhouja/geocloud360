import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
};

export default function ProtectedRoute({ children }: Props) {
  const token = localStorage.getItem("access_token"); // ou "token" selon ton code

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
