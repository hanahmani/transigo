import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { libelleRole } from "../types";

/** En-tête commun aux espaces connectés. */
export function AppLayout() {
  const { utilisateur, deconnexion } = useAuth();
  const navigate = useNavigate();

  async function quitter() {
    await deconnexion();
    navigate("/connexion", { replace: true });
  }

  return (
    <div className="min-h-screen">
      <header className="bg-navy-800 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="" className="h-10 w-10 rounded-lg" />
            <span className="text-xl font-bold">
              Transig<span className="text-brand-500">o</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right text-sm">
              <div className="font-medium">{utilisateur?.nom}</div>
              <div className="text-navy-100">{utilisateur && libelleRole[utilisateur.role]}</div>
            </div>
            <button onClick={quitter}
                    className="rounded-lg border border-white/30 px-3 py-1.5 text-sm transition hover:bg-white/10">
              Déconnexion
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

/** Carte d'indicateur : les valeurs seront branchées aux étapes suivantes. */
export function CarteIndicateur({ titre, note }: { titre: string; note: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-sm text-slate-500">{titre}</p>
      <p className="mt-2 text-3xl font-bold text-navy-800">—</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </div>
  );
}
