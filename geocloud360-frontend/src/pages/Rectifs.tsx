import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  getRectifs,
  getSites,
  getUsersForMessages,
  createRectif,
  updateRectif,
  deleteRectif,
} from "../services/api";

interface Site {
  id: number;
  nom_site?: string;
  code?: string;
}

interface UserMini {
  id: number;
  email?: string;
  nom_complet?: string;
  role?: string;
}

interface Rectif {
  id: number;
  titre: string;
  description?: string;
  type_rectif?: string;
  statut?: string;
  priorite?: string;
  site?: number;
  assignee?: number;
  assignee_name?: string;
  date_prevue?: string;
}

const label: React.CSSProperties = {
  display: "block",
  marginBottom: 7,
  fontSize: 12,
  fontWeight: 900,
  color: "rgba(229,231,235,0.78)",
};

const input: React.CSSProperties = {
  width: "100%",
  border: "1px solid rgba(255,255,255,0.12)",
  background: "rgba(255,255,255,0.06)",
  color: "#e5e7eb",
  borderRadius: 14,
  padding: "12px 14px",
  outline: "none",
  fontSize: 13,
  boxSizing: "border-box",
};

const primary: React.CSSProperties = {
  border: "1px solid rgba(59,130,246,0.38)",
  background: "linear-gradient(135deg, rgba(37,99,235,0.95), rgba(59,130,246,0.82))",
  color: "white",
  borderRadius: 14,
  padding: "12px 16px",
  cursor: "pointer",
  fontWeight: 950,
};

const secondary: React.CSSProperties = {
  border: "1px solid rgba(255,255,255,0.12)",
  background: "rgba(255,255,255,0.06)",
  color: "#e5e7eb",
  borderRadius: 14,
  padding: "12px 16px",
  cursor: "pointer",
  fontWeight: 850,
};

export default function Rectifs() {
  const location = useLocation();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [rectifs, setRectifs] = useState<Rectif[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [users, setUsers] = useState<UserMini[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Rectif | null>(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  const [form, setForm] = useState({
    titre: "",
    description: "",
    type_rectif: "UPDATE_SITE",
    statut: "A_FAIRE",
    priorite: "MOYENNE",
    site: "",
    assignee: "",
    date_prevue: "",
  });

  useEffect(() => {
    const resize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const resetForm = () => {
    setForm({
      titre: "",
      description: "",
      type_rectif: "UPDATE_SITE",
      statut: "A_FAIRE",
      priorite: "MOYENNE",
      site: "",
      assignee: "",
      date_prevue: "",
    });
  };

  const refresh = async () => {
    try {
      setLoading(true);

      const [rRes, sRes, uRes] = await Promise.all([
        getRectifs(),
        getSites(),
        getUsersForMessages(),
      ]);

      setRectifs(rRes.data ?? []);
      setSites(sRes.data ?? []);
      setUsers((uRes.data ?? []).filter((u: UserMini) => u.role === "TECHNICIEN"));
    } catch (err) {
      console.error("Erreur chargement rectifs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const siteId = params.get("site");
    const open = params.get("open");

    if (siteId && open === "1") {
      setForm((prev) => ({ ...prev, site: siteId }));
      setEditing(null);
      setShowModal(true);
    }
  }, [location.search]);

  const stats = useMemo(() => {
    return {
      total: rectifs.length,
      afaire: rectifs.filter((r) => r.statut === "A_FAIRE").length,
      encours: rectifs.filter((r) => r.statut === "EN_COURS").length,
      termine: rectifs.filter((r) => r.statut === "TERMINE").length,
      critique: rectifs.filter((r) => r.priorite === "CRITIQUE").length,
    };
  }, [rectifs]);

  const submit = async () => {
    if (!form.titre || !form.site) {
      alert("Titre et site sont obligatoires.");
      return;
    }

    try {
      const payload = {
        titre: form.titre,
        description: form.description,
        type_rectif: form.type_rectif,
        statut: form.statut,
        priorite: form.priorite,
        site: Number(form.site),
        assignee: form.assignee ? Number(form.assignee) : null,
        date_prevue: form.date_prevue || null,
      };

      if (editing) await updateRectif(editing.id, payload);
      else await createRectif(payload);

      setShowModal(false);
      setEditing(null);
      resetForm();
      refresh();
    } catch (err) {
      console.error("Erreur enregistrement rectif:", err);
      alert("Erreur lors de l’enregistrement.");
    }
  };

  const removeRectif = async (id: number) => {
    if (!window.confirm("Supprimer cette rectif ?")) return;

    try {
      await deleteRectif(id);
      refresh();
    } catch (err) {
      console.error("Erreur suppression rectif:", err);
    }
  };

  const openEdit = (r: Rectif) => {
    setEditing(r);
    setForm({
      titre: r.titre || "",
      description: r.description || "",
      type_rectif: r.type_rectif || "UPDATE_SITE",
      statut: r.statut || "A_FAIRE",
      priorite: r.priorite || "MOYENNE",
      site: String(r.site || ""),
      assignee: String(r.assignee || ""),
      date_prevue: r.date_prevue ? r.date_prevue.slice(0, 16) : "",
    });
    setShowModal(true);
  };

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("refresh");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  const statCard = (title: string, value: number) => (
    <div
      style={{
        background: "rgba(15,23,42,0.78)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 18,
        padding: isMobile ? 14 : 18,
      }}
    >
      <div style={{ color: "rgba(229,231,235,0.58)", fontSize: 12, fontWeight: 800 }}>
        {title}
      </div>
      <div style={{ marginTop: 8, fontSize: isMobile ? 24 : 30, fontWeight: 950 }}>
        {value}
      </div>
    </div>
  );

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "radial-gradient(900px 500px at 20% 0%, rgba(59,130,246,0.14), transparent 60%), #08111f",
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
            marginBottom: 18,
            flexDirection: isMobile ? "column" : "row",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: isMobile ? 25 : 32 }}>
              Rectifs / Affectations
            </h1>
            <p style={{ marginTop: 7, color: "rgba(229,231,235,0.65)" }}>
              Gestion des missions terrain et interventions correctives.
            </p>
          </div>

          <div
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              justifyContent: isMobile ? "center" : "flex-end",
              width: isMobile ? "100%" : "auto",
            }}
          >
            <button
              onClick={() => {
                setEditing(null);
                resetForm();
                setShowModal(true);
              }}
              style={{
                ...primary,
                width: isMobile ? "100%" : "auto",
                borderRadius: 16,
              }}
            >
              + Nouvelle affectation
            </button>

            <button
              onClick={() => navigate(-1)}
              style={{
                ...secondary,
                borderRadius: 999,
                padding: isMobile ? "8px 10px" : "12px 16px",
                fontSize: isMobile ? 11 : 13,
                minWidth: isMobile ? 88 : "auto",
              }}
            >
              ← Retour
            </button>

            <button
              onClick={handleLogout}
              style={{
                border: "1px solid rgba(34,197,94,0.38)",
                background: "rgba(34,197,94,0.16)",
                color: "#e5e7eb",
                borderRadius: 999,
                padding: isMobile ? "8px 10px" : "12px 16px",
                cursor: "pointer",
                fontWeight: 900,
                fontSize: isMobile ? 11 : 13,
                minWidth: isMobile ? 105 : "auto",
              }}
            >
              Déconnexion
            </button>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile
              ? "repeat(2, minmax(0, 1fr))"
              : "repeat(5, minmax(0, 1fr))",
            gap: 12,
            marginBottom: 20,
          }}
        >
          {statCard("Total", stats.total)}
          {statCard("À faire", stats.afaire)}
          {statCard("En cours", stats.encours)}
          {statCard("Terminé", stats.termine)}
          {statCard("Critique", stats.critique)}
        </div>

        {isMobile ? (
          <div style={{ display: "grid", gap: 12 }}>
            {loading ? (
              <div style={secondary}>Chargement...</div>
            ) : rectifs.length === 0 ? (
              <div style={{ ...secondary, cursor: "default" }}>
                Aucune rectif trouvée.
              </div>
            ) : (
              rectifs.map((r) => (
                <div
                  key={r.id}
                  style={{
                    background: "rgba(15,23,42,0.82)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 20,
                    padding: 16,
                    boxShadow: "0 14px 35px rgba(0,0,0,0.24)",
                  }}
                >
                  <div style={{ fontSize: 18, fontWeight: 950, marginBottom: 8 }}>
                    {r.titre}
                  </div>

                  <div style={{ display: "grid", gap: 6, fontSize: 13, color: "rgba(229,231,235,0.75)" }}>
                    <div><strong>Type :</strong> {r.type_rectif || "—"}</div>
                    <div><strong>Statut :</strong> {r.statut || "—"}</div>
                    <div><strong>Priorité :</strong> {r.priorite || "—"}</div>
                    <div><strong>Technicien :</strong> {r.assignee_name || "—"}</div>
                  </div>

                  <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                    <button onClick={() => openEdit(r)} style={{ ...primary, flex: 1, padding: "10px 12px" }}>
                      Modifier
                    </button>
                    <button onClick={() => removeRectif(r.id)} style={{ ...secondary, flex: 1, padding: "10px 12px" }}>
                      Supprimer
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div
            style={{
              background: "rgba(255,255,255,0.04)",
              borderRadius: 20,
              overflow: "hidden",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "rgba(255,255,255,0.04)" }}>
                  <th style={{ padding: 14, textAlign: "left" }}>Titre</th>
                  <th>Type</th>
                  <th>Statut</th>
                  <th>Priorité</th>
                  <th>Technicien</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} style={{ padding: 20 }}>Chargement...</td>
                  </tr>
                ) : rectifs.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: 20 }}>Aucune rectif trouvée.</td>
                  </tr>
                ) : (
                  rectifs.map((r) => (
                    <tr key={r.id} style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                      <td style={{ padding: 14 }}>{r.titre}</td>
                      <td>{r.type_rectif || "—"}</td>
                      <td>{r.statut || "—"}</td>
                      <td>{r.priorite || "—"}</td>
                      <td>{r.assignee_name || "—"}</td>
                      <td>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button onClick={() => openEdit(r)} style={{ ...primary, padding: "8px 10px" }}>
                            Modifier
                          </button>
                          <button onClick={() => removeRectif(r.id)} style={{ ...secondary, padding: "8px 10px" }}>
                            Supprimer
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.72)",
            display: "grid",
            placeItems: "center",
            zIndex: 999,
            padding: 20,
          }}
        >
          <div
            style={{
              width: "min(860px, 96vw)",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "linear-gradient(180deg, rgba(15,23,42,0.98), rgba(8,17,31,0.98))",
              borderRadius: 26,
              padding: isMobile ? 12 : 24,
              border: "1px solid rgba(255,255,255,0.10)",
              color: "#e5e7eb",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                marginBottom: 22,
                flexDirection: isMobile ? "column" : "row",
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: isMobile ? 22 : 26 }}>
                  {editing ? "Modifier l’affectation" : "Créer une affectation Rectif"}
                </h2>
                <p style={{ marginTop: 8, color: "rgba(229,231,235,0.62)" }}>
                  Affecter un technicien à un site avec priorité, délai et description.
                </p>
              </div>

              <button onClick={() => setShowModal(false)} style={secondary}>
                ✕
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
                gap: 14,
              }}
            >
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={label}>Titre *</label>
                <input
                  placeholder="Ex : Vérifier panne antenne site Ariana"
                  value={form.titre}
                  onChange={(e) => setForm({ ...form, titre: e.target.value })}
                  style={input}
                />
              </div>

              <div>
                <label style={label}>Site concerné *</label>
                <select value={form.site} onChange={(e) => setForm({ ...form, site: e.target.value })} style={input}>
                  <option value="">Choisir un site</option>
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nom_site} {s.code ? `(${s.code})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={label}>Technicien affecté</label>
                <select value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })} style={input}>
                  <option value="">Choisir un technicien</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nom_complet || u.email}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={label}>Date prévue</label>
                <input
                  type="datetime-local"
                  value={form.date_prevue}
                  onChange={(e) => setForm({ ...form, date_prevue: e.target.value })}
                  style={input}
                />
              </div>

              <div>
                <label style={label}>Type de rectif</label>
                <select value={form.type_rectif} onChange={(e) => setForm({ ...form, type_rectif: e.target.value })} style={input}>
                  <option value="UPDATE_SITE">Mise à jour site</option>
                  <option value="MAINTENANCE">Maintenance</option>
                  <option value="PANNE">Panne</option>
                  <option value="CONTROLE">Contrôle terrain</option>
                  <option value="PROBLEME_VOISINAGE">Problème voisinage</option>
                  <option value="AUTRE">Autre</option>
                </select>
              </div>

              <div>
                <label style={label}>Priorité</label>
                <select value={form.priorite} onChange={(e) => setForm({ ...form, priorite: e.target.value })} style={input}>
                  <option value="BASSE">Basse</option>
                  <option value="MOYENNE">Moyenne</option>
                  <option value="HAUTE">Haute</option>
                  <option value="CRITIQUE">Critique</option>
                </select>
              </div>

              <div>
                <label style={label}>Statut</label>
                <select value={form.statut} onChange={(e) => setForm({ ...form, statut: e.target.value })} style={input}>
                  <option value="A_FAIRE">À faire</option>
                  <option value="EN_COURS">En cours</option>
                  <option value="TERMINE">Terminé</option>
                  <option value="ANNULE">Annulé</option>
                </select>
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label style={label}>Description</label>
                <textarea
                  placeholder="Décrire la mission, problème, consignes d’accès..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={5}
                  style={{ ...input, resize: "vertical", minHeight: 110 }}
                />
              </div>
            </div>

            <div
              style={{
                marginTop: 22,
                display: "flex",
                justifyContent: "space-between",
                alignItems: isMobile ? "stretch" : "center",
                gap: 12,
                flexDirection: isMobile ? "column" : "row",
              }}
            >
              <div style={{ color: "rgba(229,231,235,0.58)", fontSize: 12 }}>
                Le technicien recevra une notification après l’enregistrement.
              </div>

              <div style={{ display: "flex", gap: 10, flexDirection: isMobile ? "column" : "row" }}>
                <button onClick={() => setShowModal(false)} style={secondary}>
                  Fermer
                </button>
                <button onClick={submit} style={primary}>
                  Enregistrer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}