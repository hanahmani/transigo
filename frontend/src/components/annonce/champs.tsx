import type { ReactNode } from "react";
import { Check } from "lucide-react";

/** Pastilles à choix unique (listes courtes). */
export function Choix<T extends string>({ valeurs, valeur, onChange, libelle, label }: {
  valeurs: readonly T[];
  valeur: T | null;
  onChange: (v: T) => void;
  libelle: (v: T) => string;
  label?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {valeurs.map((v) => (
        <Pastille key={v} choisie={valeur === v} onClick={() => onChange(v)} role="radio">{libelle(v)}</Pastille>
      ))}
    </div>
  );
}

/** Pastilles à choix multiple (options). */
export function ChoixMultiple<T extends string>({ valeurs, valeur, onChange, libelle, label }: {
  valeurs: readonly T[];
  valeur: T[];
  onChange: (v: T[]) => void;
  libelle: (v: T) => string;
  label?: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {valeurs.map((v) => {
        const choisie = valeur.includes(v);
        return (
          <Pastille key={v} choisie={choisie} coche onClick={() => onChange(choisie ? valeur.filter((x) => x !== v) : [...valeur, v])}>
            {libelle(v)}
          </Pastille>
        );
      })}
    </div>
  );
}

function Pastille({ choisie, coche, onClick, role, children }: {
  choisie: boolean; coche?: boolean; onClick: () => void; role?: string; children: ReactNode;
}) {
  return (
    <button type="button" role={role} aria-checked={role ? choisie : undefined} aria-pressed={role ? undefined : choisie}
            onClick={onClick}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm transition ${
              choisie
                ? "border-navy-900 bg-navy-900 font-medium text-white"
                : "border-slate-300 bg-white text-slate-700 hover:border-navy-400"
            }`}>
      {coche && choisie && <Check size={14} strokeWidth={3} aria-hidden="true" />}
      {children}
    </button>
  );
}

/** Interrupteur oui / non. */
export function Interrupteur({ label, valeur, onChange }: { label: string; valeur: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
      <span className="text-sm text-slate-700">{label}</span>
      <input type="checkbox" role="switch" checked={valeur} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden="true"
            className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition peer-checked:bg-navy-800 peer-focus-visible:ring-2 peer-focus-visible:ring-navy-300 after:absolute after:start-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5" />
    </label>
  );
}

/** Bloc titré d'un formulaire. */
export function Section({ titre, aide, children }: { titre: string; aide?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <h2 className="text-lg font-semibold text-navy-900">{titre}</h2>
      {aide && <p className="mt-0.5 text-sm text-slate-500">{aide}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export function Etiquette({ texte, requis, children }: { texte: string; requis?: boolean; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="mb-1.5 block text-sm font-medium">{texte}{requis && " *"}</p>
      {children}
    </div>
  );
}
