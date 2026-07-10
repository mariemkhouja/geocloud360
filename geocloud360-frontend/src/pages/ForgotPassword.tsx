import { useState } from "react";
import { Link } from "react-router-dom";
import { forgotPassword } from "../services/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      const res = await forgotPassword(email);
      setMessage(res.data.message || "Demande envoyée.");
    } catch {
      setError("Une erreur est survenue.");
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-logo-circle">S</div>
          <div>
            <h1>Mot de passe oublié</h1>
            <p>Entrez votre email pour continuer</p>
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

          <button type="submit">Envoyer</button>

          {message && <p className="auth-success">{message}</p>}
          {error && <p className="auth-error">{error}</p>}
        </form>

        <p className="auth-footer-text">
          <Link to="/login">Retour à la connexion</Link>
        </p>
      </div>
    </div>
  );
}