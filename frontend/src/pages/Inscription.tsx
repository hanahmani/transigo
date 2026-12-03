import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { messageErreur } from "../api/client";
import { useAuth, type InscriptionData } from "../auth/AuthContext";
import { AuthShell, boutonPrincipal, inputClass } from "../components/AuthShell";
import { accueilParRole } from "../types";

const typesCompte = [
  { role: "CLIENT", titre: "Expéditeur", description: "J'ai des marchandises à transporter" },
  { role: "TRANSPORTEUR", titre: "Transporteur", description: "Je propose mes véhicules" },
] as const;

export default function Inscription() {
  const { utilisateur, inscription } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<InscriptionData>({
    nom: "", email: "", telephone: "", entreprise: "", motDePasse: "", role: "CLIENT",
  });
  const [confirmation, setConfirmation] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  if (utilisateur) return <Navigate to={accueilParRole[utilisateur.role]} replace />;

  const maj = (champ: keyof InscriptionData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [champ]: e.target.value });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    if (form.motDePasse !== confirmation) {
      setErreur("Les deux mots de passe ne correspondent pas.");
      return;
    }
    setEnvoi(true);
    try {
      const res = await inscription(form);
      if (res.token) {
        navigate(accueilParRole[res.utilisateur.role], { replace: true });
      } else {
        setSucces(res.message ?? "Compte créé.");
      }
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  if (succes) {
    return (
      <AuthShell titre="Inscription envoyée" sousTitre="Merci de votre confiance">
        <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-green-800">{succes}</div>
        <Link to="/connexion" className={`${boutonPrincipal} mt-6 block text-center`}>
          Retour à la connexion
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell titre="Créer un compte" sousTitre="Rejoignez la plateforme Transigo">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {typesCompte.map((t) => (
            <button key={t.role} type="button" onClick={() => setForm({ ...form, role: t.role })}
                    className={`rounded-xl border-2 p-3 text-left transition ${
                      form.role === t.role
                        ? "border-brand-500 bg-brand-50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}>
              <span className="block font-semibold text-navy-900">{t.titre}</span>
              <span className="text-xs text-slate-500">{t.description}</span>
            </button>
          ))}
        </div>

        {form.role === "TRANSPORTEUR" && (
          <p className="rounded-lg bg-navy-50 px-3 py-2 text-sm text-navy-700">
            Les comptes transporteurs sont activés après vérification par notre équipe.
          </p>
        )}

        <div>
          <label className="mb-1 block text-sm font-medium">Nom complet *</label>
          <input required className={inputClass} value={form.nom} onChange={maj("nom")} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Entreprise</label>
          <input className={inputClass} value={form.entreprise} onChange={maj("entreprise")} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Email *</label>
            <input type="email" required autoComplete="email" className={inputClass}
                   value={form.email} onChange={maj("email")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Téléphone</label>
            <input type="tel" placeholder="+216 ..." className={inputClass}
                   value={form.telephone} onChange={maj("telephone")} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Mot de passe *</label>
            <input type="password" required minLength={8} autoComplete="new-password" className={inputClass}
                   value={form.motDePasse} onChange={maj("motDePasse")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Confirmation *</label>
            <input type="password" required autoComplete="new-password" className={inputClass}
                   value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
          </div>
        </div>

        {erreur && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erreur}</p>}

        <button type="submit" disabled={envoi} className={boutonPrincipal}>
          {envoi ? "Création…" : "Créer mon compte"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Déjà inscrit ?{" "}
        <Link to="/connexion" className="font-semibold text-navy-700 hover:underline">Se connecter</Link>
      </p>
    </AuthShell>
  );
}
