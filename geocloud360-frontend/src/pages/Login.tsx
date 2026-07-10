import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login } from "../services/api";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await login(email, password);
      localStorage.setItem("access_token", res.data.access);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      navigate("/home");
    } catch (err: any) {
      console.log("LOGIN ERROR:", err?.response?.data);
      const data = err?.response?.data;
      if (data?.detail) {
        setError(data.detail);
      } else {
        setError("Erreur de connexion.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <img
  src="/images.png"
  alt="SOTETEL"
  className="auth-logo"
/>
          <div>
            <h1>GeoCloud360</h1>
            <p>Connexion à la plateforme Sotetel</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <input
            type="email"
            placeholder="Adresse email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div className="auth-links-row">
            <Link to="/forgot-password">Mot de passe oublié ?</Link>
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "Connexion..." : "Se connecter"}
          </button>

          {error && <p className="auth-error">{error}</p>}
        </form>

        <p className="auth-footer-text">
          Vous n’avez pas de compte ? <Link to="/register">Créer un compte</Link>
        </p>
      </div>
    </div>
  );
}