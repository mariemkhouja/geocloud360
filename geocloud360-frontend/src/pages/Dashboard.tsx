import AdminDashboardView from "./AdminDashboardView";
import TechnicianDashboardView from "./TechnicianDashboardView";

export type StoredUser = {
  id?: number;
  username?: string;
  email?: string;
  nom_complet?: string;
  role?: string;
};

export default function Dashboard() {
  const rawUser = localStorage.getItem("user");
  const user: StoredUser | null = rawUser ? JSON.parse(rawUser) : null;

  if (!user) {
    window.location.href = "/login";
    return null;
  }

  const role = String(user.role || "").toUpperCase();

  if (role === "TECHNICIEN") {
    return <TechnicianDashboardView user={user} />;
  }

  return <AdminDashboardView user={user} />;
}