import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, {
  getMessages,
  sendMessage,
  markMessageAsRead,
  getUsersForMessages,
} from "../services/api";

interface UserMini {
  id: number;
  email?: string;
  nom_complet?: string;
  role?: string;
}

interface Message {
  id: number;
  expediteur: number;
  destinataire?: number | null;
  groupe?: number | null;
  expediteur_name?: string;
  destinataire_name?: string;
  contenu: string;
  lu: boolean;
  created_at: string;
}

interface ConversationGroup {
  id: number;
  nom: string;
  membres: number[];
  membres_names?: string[];
}

const card: React.CSSProperties = {
  background: "rgba(15,23,42,0.78)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 22,
  boxShadow: "0 18px 40px rgba(0,0,0,0.25)",
};

const input: React.CSSProperties = {
  width: "100%",
  border: "1px solid rgba(255,255,255,0.12)",
  background: "rgba(255,255,255,0.06)",
  color: "#e5e7eb",
  borderRadius: 14,
  padding: "12px 14px",
  outline: "none",
  boxSizing: "border-box",
};

const btn: React.CSSProperties = {
  border: "1px solid rgba(59,130,246,0.35)",
  background: "rgba(59,130,246,0.18)",
  color: "#e5e7eb",
  borderRadius: 14,
  padding: "11px 14px",
  fontWeight: 900,
  cursor: "pointer",
};

export default function Messagerie() {
  const navigate = useNavigate();

  const [messages, setMessages] = useState<Message[]>([]);
  const [users, setUsers] = useState<UserMini[]>([]);
  const [groups, setGroups] = useState<ConversationGroup[]>([]);
  const [selectedUser, setSelectedUser] = useState<number | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<number | null>(null);
  const [mode, setMode] = useState<"user" | "group">("user");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);

  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<number[]>([]);

  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const resize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const currentUser = useMemo(() => {
    try {
      const raw = localStorage.getItem("user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  const currentUserId = currentUser?.id;

  const conversationOpened =
    (mode === "user" && selectedUser !== null) ||
    (mode === "group" && selectedGroup !== null);

  const refresh = async () => {
    try {
      setLoading(true);
      const [mRes, uRes] = await Promise.all([
        getMessages(),
        getUsersForMessages(),
      ]);

      setMessages(mRes.data ?? []);
      setUsers(uRes.data ?? []);

      try {
        const gRes = await api.get("/conversation-groups/");
        setGroups(gRes.data ?? []);
      } catch {
        setGroups([]);
      }
    } catch (err) {
      console.error("Erreur chargement messagerie:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const visibleMessages = useMemo(() => {
    if (mode === "user" && selectedUser) {
      return messages.filter(
        (m) =>
          !m.groupe &&
          ((Number(m.expediteur) === Number(selectedUser) &&
            Number(m.destinataire) === Number(currentUserId)) ||
            (Number(m.expediteur) === Number(currentUserId) &&
              Number(m.destinataire) === Number(selectedUser)))
      );
    }

    if (mode === "group" && selectedGroup) {
      return messages.filter((m) => Number(m.groupe) === Number(selectedGroup));
    }

    return [];
  }, [messages, selectedUser, selectedGroup, mode, currentUserId]);

  const send = async () => {
    if (!content.trim()) return;

    try {
      if (mode === "user") {
        if (!selectedUser) return alert("Choisis un destinataire.");

        await sendMessage({
          destinataire: selectedUser,
          contenu: content,
        });
      } else {
        if (!selectedGroup) return alert("Choisis un groupe.");

        await api.post("/messages/", {
          groupe: selectedGroup,
          contenu: content,
        });
      }

      setContent("");
      refresh();
    } catch (err) {
      console.error("Erreur envoi message:", err);
      alert("Erreur lors de l’envoi du message.");
    }
  };

  const openMessage = async (m: Message) => {
    try {
      if (!m.lu && Number(m.destinataire) === Number(currentUserId)) {
        await markMessageAsRead(m.id);
        refresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleMember = (id: number) => {
    setSelectedMembers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const createGroup = async () => {
    if (!groupName.trim()) return alert("Nom du groupe obligatoire.");
    if (selectedMembers.length === 0) return alert("Choisis au moins un membre.");

    try {
      await api.post("/conversation-groups/", {
        nom: groupName,
        membres: selectedMembers,
      });

      setGroupName("");
      setSelectedMembers([]);
      setShowGroupModal(false);
      refresh();
    } catch (err) {
      console.error("Erreur création groupe:", err);
      alert("Erreur lors de la création du groupe.");
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(900px 500px at 20% 0%, rgba(59,130,246,0.14), transparent 60%), #08111f",
        color: "#e5e7eb",
        padding: isMobile ? 12 : 24,
      }}
    >
      <div style={{ maxWidth: 1400, margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            alignItems: isMobile ? "flex-start" : "center",
            marginBottom: 20,
            flexDirection: isMobile ? "column" : "row",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: isMobile ? 25 : 30 }}>
              Messagerie
            </h1>
            <p style={{ marginTop: 6, color: "rgba(229,231,235,0.65)" }}>
              Messages privés et groupes GeoCloud360
            </p>
          </div>

          <div style={{ display: "flex", gap: 8, width: isMobile ? "100%" : "auto" }}>
            <button
              style={{ ...btn, flex: isMobile ? 1 : undefined, fontSize: 13 }}
              onClick={() => setShowGroupModal(true)}
            >
              + Groupe
            </button>

            <button
              style={{
                ...btn,
                flex: isMobile ? 1 : undefined,
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
                fontSize: 13,
              }}
              onClick={() => navigate(-1)}
            >
              ← Retour
            </button>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr" : "340px 1fr",
            gap: 18,
          }}
        >
          <div
            style={{
              ...card,
              padding: isMobile ? 12 : 16,
              display: isMobile && conversationOpened ? "none" : "block",
            }}
          >
            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              <button
                onClick={() => {
                  setMode("user");
                  setSelectedGroup(null);
                }}
                style={{
                  ...btn,
                  flex: 1,
                  background:
                    mode === "user"
                      ? "rgba(59,130,246,0.25)"
                      : "rgba(255,255,255,0.05)",
                }}
              >
                Privé
              </button>

              <button
                onClick={() => {
                  setMode("group");
                  setSelectedUser(null);
                }}
                style={{
                  ...btn,
                  flex: 1,
                  background:
                    mode === "group"
                      ? "rgba(59,130,246,0.25)"
                      : "rgba(255,255,255,0.05)",
                }}
              >
                Groupes
              </button>
            </div>

            {mode === "user" ? (
              <div style={{ display: "grid", gap: 10 }}>
                {users.length === 0 ? (
                  <div style={{ color: "rgba(229,231,235,0.62)" }}>
                    Aucun utilisateur.
                  </div>
                ) : (
                  users.map((u) => (
                    <button
                      key={u.id}
                      onClick={() => {
                        setMode("user");
                        setSelectedGroup(null);
                        setSelectedUser(u.id);
                      }}
                      style={{
                        textAlign: "left",
                        borderRadius: 16,
                        padding: 14,
                        cursor: "pointer",
                        color: "#e5e7eb",
                        border:
                          selectedUser === u.id
                            ? "1px solid rgba(59,130,246,0.45)"
                            : "1px solid rgba(255,255,255,0.08)",
                        background:
                          selectedUser === u.id
                            ? "rgba(59,130,246,0.16)"
                            : "rgba(255,255,255,0.04)",
                      }}
                    >
                      <div style={{ fontWeight: 900 }}>{u.nom_complet || u.email}</div>
                      <div style={{ marginTop: 4, fontSize: 12, color: "rgba(229,231,235,0.58)" }}>
                        {u.role || "Utilisateur"}
                      </div>
                    </button>
                  ))
                )}
              </div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {groups.length === 0 ? (
                  <div style={{ color: "rgba(229,231,235,0.62)" }}>
                    Aucun groupe.
                  </div>
                ) : (
                  groups.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => {
                        setMode("group");
                        setSelectedUser(null);
                        setSelectedGroup(g.id);
                      }}
                      style={{
                        textAlign: "left",
                        borderRadius: 16,
                        padding: 14,
                        cursor: "pointer",
                        color: "#e5e7eb",
                        border:
                          selectedGroup === g.id
                            ? "1px solid rgba(59,130,246,0.45)"
                            : "1px solid rgba(255,255,255,0.08)",
                        background:
                          selectedGroup === g.id
                            ? "rgba(59,130,246,0.16)"
                            : "rgba(255,255,255,0.04)",
                      }}
                    >
                      <div style={{ fontWeight: 900 }}>👥 {g.nom}</div>
                      <div style={{ marginTop: 4, fontSize: 12, color: "rgba(229,231,235,0.58)" }}>
                        {g.membres_names?.join(", ") || "Groupe"}
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div
            style={{
              ...card,
              minHeight: isMobile ? "calc(100vh - 190px)" : 620,
              display: isMobile && !conversationOpened ? "none" : "grid",
              gridTemplateRows: "auto 1fr auto",
              overflow: "hidden",
            }}
          >
            <div style={{ padding: 18, borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
              {isMobile && (
                <button
                  onClick={() => {
                    setSelectedUser(null);
                    setSelectedGroup(null);
                  }}
                  style={{
                    ...btn,
                    marginBottom: 10,
                    padding: "8px 12px",
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.12)",
                  }}
                >
                  ← Contacts
                </button>
              )}

              <div style={{ fontWeight: 950, fontSize: isMobile ? 17 : 20 }}>
                {mode === "user"
                  ? selectedUser
                    ? users.find((u) => u.id === selectedUser)?.nom_complet ||
                      users.find((u) => u.id === selectedUser)?.email
                    : "Choisir un destinataire"
                  : selectedGroup
                  ? groups.find((g) => g.id === selectedGroup)?.nom
                  : "Choisir un groupe"}
              </div>
            </div>

            <div style={{ padding: 18, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
              {loading ? (
                <div>Chargement...</div>
              ) : visibleMessages.length === 0 ? (
                <div style={{ height: "100%", display: "grid", placeItems: "center", textAlign: "center", color: "rgba(229,231,235,0.62)" }}>
                  <div>
                    <div style={{ fontSize: 44 }}>💬</div>
                    <h2 style={{ margin: "10px 0 6px", color: "#e5e7eb" }}>
                      Aucun message
                    </h2>
                    <div>Commence une nouvelle conversation.</div>
                  </div>
                </div>
              ) : (
                visibleMessages.map((m) => {
                  const mine = Number(m.expediteur) === Number(currentUserId);

                  return (
                    <div
                      key={m.id}
                      onClick={() => openMessage(m)}
                      style={{
                        alignSelf: mine ? "flex-end" : "flex-start",
                        maxWidth: isMobile ? "88%" : "70%",
                        borderRadius: 18,
                        padding: 14,
                        background: mine ? "rgba(59,130,246,0.26)" : "rgba(255,255,255,0.06)",
                        border: mine ? "1px solid rgba(59,130,246,0.35)" : "1px solid rgba(255,255,255,0.08)",
                      }}
                    >
                      <div style={{ fontSize: 12, opacity: 0.68, marginBottom: 6 }}>
                        {mine ? "Moi" : m.expediteur_name || "Utilisateur"}
                      </div>
                      <div style={{ lineHeight: 1.6 }}>{m.contenu}</div>
                      <div style={{ marginTop: 8, fontSize: 11, color: "rgba(229,231,235,0.55)" }}>
                        {new Date(m.created_at).toLocaleString("fr-FR")}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div
              style={{
                padding: 16,
                borderTop: "1px solid rgba(255,255,255,0.08)",
                display: "flex",
                gap: 10,
                flexDirection: isMobile ? "column" : "row",
              }}
            >
              <input
                placeholder="Écrire un message..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") send();
                }}
                style={input}
              />

              <button style={btn} onClick={send}>
                Envoyer
              </button>
            </div>
          </div>
        </div>
      </div>

      {showGroupModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", display: "grid", placeItems: "center", zIndex: 999, padding: 20 }}>
          <div style={{ width: "min(620px, 96vw)", background: "#0f172a", borderRadius: 24, padding: isMobile ? 12 : 24, border: "1px solid rgba(255,255,255,0.10)" }}>
            <h2 style={{ marginTop: 0 }}>Créer un groupe</h2>

            <input
              placeholder="Nom du groupe"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              style={input}
            />

            <div style={{ marginTop: 16, fontWeight: 900 }}>Membres</div>

            <div style={{ marginTop: 10, maxHeight: 260, overflowY: "auto", display: "grid", gap: 8 }}>
              {users.map((u) => (
                <label key={u.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: 12, borderRadius: 14, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(u.id)}
                    onChange={() => toggleMember(u.id)}
                  />
                  <span>{u.nom_complet || u.email}</span>
                </label>
              ))}
            </div>

            <div style={{ marginTop: 20, display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button style={{ ...btn, background: "rgba(255,255,255,0.06)" }} onClick={() => setShowGroupModal(false)}>
                Fermer
              </button>
              <button style={btn} onClick={createGroup}>
                Créer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}