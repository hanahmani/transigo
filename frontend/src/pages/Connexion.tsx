import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { messageErreur } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { AuthShell, boutonPrincipal, inputClass } from "../components/AuthShell";
import { accueilParRole } from "../types";

export default function Connexion() {
  const { utilisateur, connexion } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  if (utilisateur) return <Navigate to={accueilParRole[utilisateur.role]} replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      const u = await connexion(email, motDePasse);
      navigate(accueilParRole[u.role], { replace: true });
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <AuthShell titre="Connexion" sousTitre="Accédez à votre espace Transigo">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">Email</label>
          <input type="email" required autoComplete="email" className={inputClass}
                 value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Mot de passe</label>
          <input type="password" required autoComplete="current-password" className={inputClass}
                 value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} />
        </div>

        {erreur && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erreur}</p>}

        <button type="submit" disabled={envoi} className={boutonPrincipal}>
          {envoi ? "Connexion…" : "Se connecter"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Pas encore de compte ?{" "}
        <Link to="/inscription" className="font-semibold text-navy-700 hover:underline">
          Créer un compte
        </Link>
      </p>
    </AuthShell>
  );
}
