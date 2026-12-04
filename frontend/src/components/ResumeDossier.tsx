import type { ReactNode } from "react";
import { carte, formatDate, formatTelephone } from "./ui";
import { libelleActivite, type Dossier } from "../types";

/** Fiche du transporteur : identité, société, activités, véhicules, zones (espace transporteur et admin). */
export function ResumeDossier({ dossier }: { dossier: Dossier }) {
  const { utilisateur: u, profil: p } = dossier;
  const toutesZones = p.zones.length === 24;

  return (
    <div className={`${carte} divide-y divide-slate-100`}>
      <Ligne titre="Identité">
        <div className="font-medium text-navy-900">{u.prenom} {u.nom}</div>
        <div className="text-slate-500">
          {formatTelephone(u.telephone)}{u.email ? ` · ${u.email}` : ""}
        </div>
        <div className="text-slate-500">
          {[p.adresse, p.codePostal, p.ville].filter(Boolean).join(", ")}
        </div>
      </Ligne>

      <Ligne titre="Statut">
        {p.societe ? (
          <>
            <div className="font-medium text-navy-900">Société · {p.raisonSociale}</div>
            <div className="text-slate-500">Matricule fiscal : {p.matriculeFiscal}</div>
          </>
        ) : (
          <div className="text-navy-900">Transporteur indépendant</div>
        )}
        {(p.registreCommerce || p.responsableAdministratif || p.fax) && (
          <div className="text-slate-500">
            {[p.registreCommerce && `RC : ${p.registreCommerce}`,
              p.responsableAdministratif && `Responsable : ${p.responsableAdministratif}`,
              p.fax && `Fax : ${p.fax}`].filter(Boolean).join(" · ")}
          </div>
        )}
      </Ligne>

      <Ligne titre="Activités">
        <Pastilles valeurs={p.activites.map((a) => libelleActivite[a])} couleur="navy" />
      </Ligne>

      <Ligne titre="Véhicules">
        <Pastilles valeurs={p.categories.map((c) => c.capaciteFr ? `${c.libelleFr} (${c.capaciteFr})` : c.libelleFr)} />
      </Ligne>

      <Ligne titre="Zones desservies">
        <Pastilles valeurs={toutesZones ? ["Toute la Tunisie"] : p.zones.map((z) => z.nomFr)} />
      </Ligne>

      <Ligne titre="Inscription">
        <span className="text-slate-600">
          Inscrit le {formatDate(u.creeLe)}{p.valideLe ? ` · validé le ${formatDate(p.valideLe)}` : ""}
        </span>
      </Ligne>
    </div>
  );
}

function Ligne({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[160px_1fr] sm:gap-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 sm:pt-0.5">{titre}</div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function Pastilles({ valeurs, couleur = "gris" }: { valeurs: string[]; couleur?: "gris" | "navy" }) {
  const style = couleur === "navy" ? "bg-navy-50 text-navy-700" : "bg-slate-100 text-slate-700";
  return (
    <div className="flex flex-wrap gap-1.5">
      {valeurs.map((v) => (
        <span key={v} className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}>{v}</span>
      ))}
    </div>
  );
}
