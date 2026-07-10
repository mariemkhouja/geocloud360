import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../services/api";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nom_complet: "",
    email: "",
    password: "",
    password_confirm: "",
    role: "TECHNICIEN",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await register(form);
      setSuccess("Compte créé avec succès. Vous pouvez maintenant vous connecter.");
      setTimeout(() => navigate("/login"), 1200);
    } catch (err: any) {
        console.log("REGISTER ERROR:", err?.response?.data);
        const data = err?.response?.data;
        if (data?.email) {
          setError(data.email[0]);
        } else if (data?.password) {
          setError(data.password[0]);
        } else if (data?.detail) {
        } else {
            setError(JSON.stringify(data));
  }
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-logo-circle">S</div>
          <div>
            <h1>Créer un compte</h1>
            <p>Accès GeoCloud360 - Sotetel</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <input
            name="nom_complet"
            type="text"
            placeholder="Nom complet"
            value={form.nom_complet}
            onChange={onChange}
            required
          />

          <input
            name="email"
            type="email"
            placeholder="Adresse email"
            value={form.email}
            onChange={onChange}
            required
          />

          <select name="role" value={form.role} onChange={onChange}>
            <option value="TECHNICIEN">Technicien</option>
            <option value="ADMIN">Administrateur</option>
          </select>

          <input
            name="password"
            type="password"
            placeholder="Mot de passe"
            value={form.password}
            onChange={onChange}
            required
          />

          <input
            name="password_confirm"
            type="password"
            placeholder="Confirmer le mot de passe"
            value={form.password_confirm}
            onChange={onChange}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Création..." : "Créer un compte"}
          </button>

          {error && <p className="auth-error">{error}</p>}
          {success && <p className="auth-success">{success}</p>}
        </form>

        <p className="auth-footer-text">
          Déjà un compte ? <Link to="/login">Se connecter</Link>
        </p>
      </div>
    </div>
  );
}