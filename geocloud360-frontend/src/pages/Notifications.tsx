import { useEffect, useState } from "react";
import { getNotifications, markNotificationRead } from "../services/api";
import { useNavigate } from "react-router-dom";

interface NotificationItem {
  id: number;
  type_notification: string;
  titre: string;
  message?: string;
  lu: boolean;
  created_at: string;
  site?: number | null;
  rectif?: number | null;
}

export default function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      setLoading(true);
      const res = await getNotifications();
      setNotifications(res.data ?? []);
    } catch (error) {
      console.error("Erreur notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const openNotification = async (notif: NotificationItem) => {
  try {
    if (!notif.lu) {
      await markNotificationRead(notif.id);
    }

    if (
      notif.type_notification === "MESSAGE_RECU" ||
      notif.type_notification === "GROUPE_MESSAGE"
    ) {
      navigate("/messagerie");
      return;
    }

    if (notif.rectif) {
      navigate("/rectifs");
      return;
    }

    if (notif.site) {
      navigate("/sites");
      return;
    }

    refresh();
  } catch (error) {
    console.error(error);
  }
};

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(900px 500px at 20% 0%, rgba(59,130,246,0.14), transparent 60%), #08111f",
        color: "#e5e7eb",
        padding: 24,
      }}
    >
      <div
        style={{
          maxWidth: 1100,
          margin: "0 auto",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 20,
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 28 }}>Notifications</h1>
            <p style={{ marginTop: 6, color: "rgba(229,231,235,0.65)" }}>
              Alertes GeoCloud360, rectifs et messages terrain
            </p>
          </div>

          <button
            onClick={() => navigate(-1)}
            style={{
              border: "1px solid rgba(255,255,255,0.12)",
              background: "rgba(255,255,255,0.06)",
              color: "#e5e7eb",
              borderRadius: 14,
              padding: "11px 16px",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            ← Retour
          </button>
        </div>

        <div
          style={{
            border: "1px solid rgba(255,255,255,0.08)",
            background: "rgba(15,23,42,0.78)",
            borderRadius: 22,
            padding: 18,
            boxShadow: "0 18px 40px rgba(0,0,0,0.25)",
          }}
        >
          {loading ? (
            <div style={{ padding: 20, color: "rgba(229,231,235,0.7)" }}>
              Chargement...
            </div>
          ) : notifications.length === 0 ? (
            <div
              style={{
                minHeight: 280,
                display: "grid",
                placeItems: "center",
                textAlign: "center",
                color: "rgba(229,231,235,0.72)",
              }}
            >
              <div>
                <div style={{ fontSize: 48, marginBottom: 12 }}>🔔</div>
                <h2 style={{ margin: 0, color: "#e5e7eb" }}>
                  Pas de notifications
                </h2>
                <p style={{ marginTop: 8 }}>
                  Aucune alerte ou notification pour le moment.
                </p>
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {notifications.map((notif) => (
                <button
                  key={notif.id}
                  onClick={() => openNotification(notif)}
                  style={{
                    textAlign: "left",
                    cursor: "pointer",
                    borderRadius: 18,
                    padding: 16,
                    border: notif.lu
                      ? "1px solid rgba(255,255,255,0.08)"
                      : "1px solid rgba(59,130,246,0.35)",
                    background: notif.lu
                      ? "rgba(255,255,255,0.04)"
                      : "rgba(59,130,246,0.12)",
                    color: "#e5e7eb",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 900, fontSize: 15 }}>
                        {notif.titre}
                      </div>
                      <div
                        style={{
                          marginTop: 6,
                          color: "rgba(229,231,235,0.68)",
                          fontSize: 13,
                        }}
                      >
                        {notif.message || "Notification GeoCloud360"}
                      </div>
                    </div>

                    {!notif.lu && (
                      <span
                        style={{
                          background: "rgba(59,130,246,0.2)",
                          border: "1px solid rgba(59,130,246,0.35)",
                          color: "#bfdbfe",
                          borderRadius: 999,
                          padding: "6px 10px",
                          fontSize: 11,
                          fontWeight: 900,
                          height: "fit-content",
                        }}
                      >
                        Nouveau
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 12,
                      color: "rgba(229,231,235,0.55)",
                    }}
                  >
                    {new Date(notif.created_at).toLocaleString("fr-FR")}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}