import { useNavigate } from "react-router-dom";

export default function Home() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const userName =
    user.nom_complet ||
    user.username ||
    user.email ||
    "Utilisateur";

  const userRole = user.role || "TECHNICIEN";

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const cardStyle: React.CSSProperties = {
    border: "1px solid rgba(255,255,255,0.10)",
    background:
      "linear-gradient(180deg, rgba(15,23,42,0.82), rgba(8,14,24,0.92))",
    borderRadius: 22,
    height: 92,
    cursor: "pointer",
    transition: "0.2s",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 20,
    fontWeight: 900,
    color: "#e5e7eb",
    boxShadow: "0 12px 30px rgba(0,0,0,0.22)",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(900px 420px at 15% 0%, rgba(59,130,246,0.22), transparent 60%), radial-gradient(700px 420px at 90% 8%, rgba(34,197,94,0.12), transparent 55%), #08111f",
        color: "#e5e7eb",
        padding: "44px 58px",
        boxSizing: "border-box",
      }}
    >
      {/* HEADER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 70,
        }}
      >
        <div>
          <h1
            style={{
              fontWeight: 950,
              fontSize: 52,
              margin: 0,
            }}
          >
            GeoCloud360
          </h1>

          <p
            style={{
              color: "rgba(229,231,235,0.68)",
              marginTop: 12,
              fontSize: 20,
            }}
          >
            Plateforme intelligente de gestion des sites GSM
          </p>

          <div style={{ marginTop: 24 }}>
            <div
              style={{
                fontSize: 24,
                fontWeight: 800,
                marginBottom: 12,
              }}
            >
              Bienvenue, {userName}
            </div>

            <div
              style={{
                display: "inline-block",
                padding: "10px 18px",
                borderRadius: 999,
                background:
                  userRole === "ADMIN"
                    ? "rgba(168,85,247,0.18)"
                    : "rgba(34,197,94,0.18)",
                border:
                  userRole === "ADMIN"
                    ? "1px solid rgba(168,85,247,0.35)"
                    : "1px solid rgba(34,197,94,0.35)",
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              {userRole === "ADMIN"
                ? "👑 Administrateur"
                : "👷 Technicien"}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
          }}
        >
          <img
            src="/sotetel-logo.png"
            alt="SOTETEL"
            style={{
              height: 95,
              objectFit: "contain",
            }}
          />

          <button
            onClick={logout}
            style={{
             background: "rgba(34,197,94,0.15)",
              border: "1px solid rgba(34,197,94,0.35)",
              color: "#fff",
              borderRadius: 14,
              padding: "12px 20px",
              cursor: "pointer",
              fontWeight: 800,
              fontSize: 14,
            }}
          >
            🚪 Déconnexion
          </button>
        </div>
      </div>

      {/* MENU */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, minmax(220px, 260px))",
          justifyContent: "center",
          gap: 24,
          marginTop: 40,
        }}
      >
        <div
          style={cardStyle}
          onClick={() => navigate("/dashboard")}
        >
          📊 Dashboard
        </div>

        <div
          style={cardStyle}
          onClick={() => navigate("/sites")}
        >
          📡 Sites
        </div>

        <div
          style={cardStyle}
          onClick={() => navigate("/equipements")}
        >
          ⚙️ Équipements
        </div>

        <div
          style={cardStyle}
          onClick={() => navigate("/notifications")}
        >
          🔔 Notifications
        </div>

        <div
          style={cardStyle}
          onClick={() => navigate("/Rectifs")}
        >
          🛠 Rectif
        </div>
      </div>
    </div>
  );
}