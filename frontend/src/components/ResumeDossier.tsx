import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLibelle } from "../api/referentiel";
import { carte, formatDate, formatTelephone } from "./ui";
import { drapeau, type Dossier } from "../types";

/** Fiche du transporteur : identité, société, activités, véhicules, zones (espace transporteur et admin). */
export function ResumeDossier({ dossier }: { dossier: Dossier }) {
  const { t } = useTranslation();
  const { nom, libelle, capacite } = useLibelle();
  const { utilisateur: u, profil: p } = dossier;
  // Zones : chaque pays desservi, avec ses régions s'il y en a (sinon tout le pays)
  const zones = p.paysDesservis.map((pays) => {
    const regions = p.regions.filter((r) => r.paysCode === pays.code).map(nom);
    return `${drapeau(pays.code)} ${nom(pays)}${regions.length ? ` : ${regions.join(", ")}` : ""}`;
  });

  return (
    <div className={`${carte} divide-y divide-slate-100`}>
      <Ligne titre={t("dossier.identite")}>
        <div className="font-medium text-navy-900">{u.prenom} {u.nom}</div>
        <div className="text-slate-500">
          {formatTelephone(u.telephone)}{u.email ? ` · ${u.email}` : ""}
        </div>
        <div className="text-slate-500">
          {[p.adresse, p.codePostal, p.ville, p.pays].filter(Boolean).join(", ")}
        </div>
      </Ligne>

      <Ligne titre={t("dossier.statut")}>
        {p.societe ? (
          <>
            <div className="font-medium text-navy-900">{t("dossier.societe")} · {p.raisonSociale}</div>
            <div className="text-slate-500">{t("validation.duChamp", { champ: t("champsApi.identifiantFiscal"), message: p.identifiantFiscal })}</div>
          </>
        ) : (
          <div className="text-navy-900">{t("dossier.independant")}</div>
        )}
        {(p.registreCommerce || p.responsableAdministratif || p.fax) && (
          <div className="text-slate-500">
            {[p.registreCommerce && t("validation.duChamp", { champ: t("champsApi.registreCommerce"), message: p.registreCommerce }),
              p.responsableAdministratif && t("validation.duChamp", { champ: t("champsApi.responsableAdministratif"), message: p.responsableAdministratif }),
              p.fax && t("validation.duChamp", { champ: t("champsApi.fax"), message: p.fax })].filter(Boolean).join(" · ")}
          </div>
        )}
      </Ligne>

      <Ligne titre={t("dossier.activites")}>
        <Pastilles valeurs={p.activites.map((a) => t(`activites.${a}`))} couleur="navy" />
      </Ligne>

      <Ligne titre={t("dossier.vehicules")}>
        <Pastilles valeurs={p.categories.map((c) => capacite(c) ? `${libelle(c)} (${capacite(c)})` : libelle(c))} />
      </Ligne>

      <Ligne titre={t("dossier.zones")}>
        <Pastilles valeurs={zones} />
      </Ligne>

      <Ligne titre={t("dossier.inscription")}>
        <span className="text-slate-600">
          {t("dossier.inscritLe", { date: formatDate(u.creeLe) })}{p.valideLe ? ` · ${t("dossier.valideLe", { date: formatDate(p.valideLe) })}` : ""}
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
