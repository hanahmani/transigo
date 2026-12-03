import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { libelleRole, type Utilisateur } from "../types";

/** Menu de chaque espace (un transporteur non validé n'a accès qu'à son dossier). */
function menu(u: Utilisateur): { to: string; libelle: string }[] {
  if (u.role === "ADMIN")
    return [
      { to: "/admin", libelle: "Transporteurs" },
      { to: "/admin/documents", libelle: "Documents" },
      { to: "/admin/types-vehicule", libelle: "Types de véhicule" },
    ];
  if (u.role === "CLIENT") return [{ to: "/client", libelle: "Tableau de bord" }];
  return u.statut === "ACTIF"
    ? [
        { to: "/transporteur", libelle: "Tableau de bord" },
        { to: "/transporteur/vehicules", libelle: "Ma flotte" },
        { to: "/transporteur/dossier", libelle: "Mon dossier" },
      ]
    : [{ to: "/transporteur/dossier", libelle: "Mon dossier" }];
}

/** En-tête commun aux espaces connectés. */
export function AppLayout() {
  const { utilisateur, deconnexion } = useAuth();
  const navigate = useNavigate();

  async function quitter() {
    await deconnexion();
    navigate("/connexion", { replace: true });
  }

  const liens = utilisateur ? menu(utilisateur) : [];

  return (
    <div className="min-h-screen">
      <header className="bg-navy-800 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="" className="h-10 w-10 rounded-lg" />
              <span className="text-xl font-bold">
                Transig<span className="text-brand-500">o</span>
              </span>
            </div>
            <nav className="hidden gap-1 md:flex">
              {liens.map((m) => (
                <NavLink key={m.to} to={m.to} end
                         className={({ isActive }) => `rounded-lg px-3 py-1.5 text-sm transition ${
                           isActive ? "bg-white/15 font-semibold" : "text-navy-100 hover:bg-white/10"
                         }`}>
                  {m.libelle}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden text-right text-sm sm:block">
              <div className="font-medium">{utilisateur?.prenom} {utilisateur?.nom}</div>
              <div className="text-navy-100">{utilisateur && libelleRole[utilisateur.role]}</div>
            </div>
            <button onClick={quitter}
                    className="rounded-lg border border-white/30 px-3 py-1.5 text-sm transition hover:bg-white/10">
              Déconnexion
            </button>
          </div>
        </div>
        {/* Menu mobile */}
        <nav className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
          {liens.map((m) => (
            <NavLink key={m.to} to={m.to} end
                     className={({ isActive }) => `whitespace-nowrap rounded-lg px-3 py-1.5 text-sm ${
                       isActive ? "bg-white/15" : "text-navy-100"
                     }`}>
              {m.libelle}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6" dir="ltr" lang="fr">
        <Outlet />
      </main>
    </div>
  );
}

/** Carte d'indicateur du tableau de bord. */
export function CarteIndicateur({ titre, valeur, note }: { titre: string; valeur?: number | string; note: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-sm text-slate-500">{titre}</p>
      <p className="mt-2 text-3xl font-bold text-navy-800">{valeur ?? "—"}</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </div>
  );
}
