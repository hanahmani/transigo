import type { ReactNode } from "react";

/** Mise en page commune des écrans de connexion et d'inscription. */
export function AuthShell({ titre, sousTitre, children }: { titre: string; sousTitre: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-navy-800 p-12 text-white lg:flex">
        <img src="/logo.png" alt="Transigo" className="h-20 w-20 rounded-2xl" />
        <div>
          <h2 className="text-4xl font-bold leading-tight">
            Votre fret,
            <br />
            <span className="text-brand-500">du chargement à la livraison.</span>
          </h2>
          <ul className="mt-8 space-y-3 text-navy-100">
            <li>• Publiez vos demandes de transport en quelques minutes</li>
            <li>• Comparez les offres de transporteurs vérifiés</li>
            <li>• Suivez vos marchandises en temps réel</li>
          </ul>
        </div>
        <p className="text-sm text-navy-100">© {new Date().getFullYear()} Transigo</p>
      </aside>

      <main className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <img src="/logo.png" alt="Transigo" className="mx-auto mb-6 h-24 w-24 lg:hidden" />
          <h1 className="text-2xl font-bold text-navy-900">{titre}</h1>
          <p className="mt-1 mb-8 text-slate-500">{sousTitre}</p>
          {children}
        </div>
      </main>
    </div>
  );
}

export const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none transition focus:border-navy-600 focus:ring-2 focus:ring-navy-100";

export const boutonPrincipal =
  "w-full rounded-lg bg-brand-500 px-4 py-2.5 font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60";
