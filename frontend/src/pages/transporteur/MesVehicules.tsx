import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ChevronRight, Plus } from "lucide-react";
import { messageErreur } from "../../api/client";
import { flotteApi } from "../../api/flotte";
import { useLibelle } from "../../api/referentiel";
import { CarteIndicateur } from "../../components/AppLayout";
import { iconeVehicule } from "../../components/auth/AuthUI";
import { resumeCapacite } from "../../components/flotte";
import { Badge, BadgeVehicule, bouton, carte, MessageErreur } from "../../components/ui";
import { drapeau, type Vehicule } from "../../types";

export default function MesVehicules() {
  const { t } = useTranslation();
  const { libelle } = useLibelle();
  const [vehicules, setVehicules] = useState<Vehicule[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    flotteApi.mesVehicules().then(setVehicules).catch((err) => setErreur(messageErreur(err)));
  }, []);

  const utilisables = vehicules?.filter((v) => v.utilisable).length ?? 0;
  const aTraiter = vehicules?.filter((v) => v.etatConformite !== "CONFORME").length ?? 0;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">{t("flotte.titre")}</h1>
          <p className="text-slate-500">{t("flotte.sousTitre")}</p>
        </div>
        {vehicules && vehicules.length > 0 && (
          <Link to="/transporteur/vehicules/nouveau" className={`${bouton} inline-flex items-center gap-1.5`}>
            <Plus size={18} aria-hidden="true" /> {t("flotte.ajouter")}
          </Link>
        )}
      </div>

      {erreur && <div className="mb-4"><MessageErreur>{erreur}</MessageErreur></div>}

      {vehicules && vehicules.length > 0 && (
        <div className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
          <CarteIndicateur titre={t("flotte.indicateurs.vehicules")} valeur={vehicules.length}
                           note={t("flotte.indicateurs.vehiculesNote")} />
          <CarteIndicateur titre={t("flotte.indicateurs.utilisables")} valeur={utilisables}
                           note={t("flotte.indicateurs.utilisablesNote")} />
          <CarteIndicateur titre={t("flotte.indicateurs.aTraiter")} valeur={aTraiter}
                           note={t("flotte.indicateurs.aTraiterNote")} />
        </div>
      )}

      {vehicules === null && !erreur && <p className="text-slate-500">{t("app.chargement")}</p>}

      {vehicules?.length === 0 && (
        <div className={`${carte} px-6 py-10 text-center`}>
          <p className="text-lg font-semibold text-navy-900">{t("flotte.vide")}</p>
          <p className="mt-1 mb-6 text-slate-500">{t("flotte.videTexte")}</p>
          <Link to="/transporteur/vehicules/nouveau" className={bouton}>{t("flotte.ajouterPremier")}</Link>
        </div>
      )}

      {vehicules && vehicules.length > 0 && (
        <ul className={`${carte} divide-y divide-slate-100`}>
          {vehicules.map((v) => {
            const Icone = iconeVehicule(v.categorie.icone);
            return (
              <li key={v.id}>
                <Link to={`/transporteur/vehicules/${v.id}`}
                      className="flex items-center gap-4 px-4 py-4 transition hover:bg-slate-50 sm:px-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                    <Icone size={22} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2">
                      <span className="font-semibold tracking-wide text-navy-900">{v.immatriculation}</span>
                      <span className="text-sm" title={v.pays}>{drapeau(v.pays)}</span>
                    </span>
                    <span className="block truncate text-sm text-slate-500">
                      {libelle(v.categorie)} · {resumeCapacite(v, t)}
                      {v.marque ? ` · ${[v.marque, v.modele].filter(Boolean).join(" ")}` : ""}
                    </span>
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      <BadgeVehicule etat={v.etatConformite} />
                      {v.disponible
                        ? <Badge couleur="vert">{t("flotte.disponible")}</Badge>
                        : <Badge couleur="gris">{t("flotte.indisponible")}</Badge>}
                    </span>
                  </span>
                  <ChevronRight size={20} className="shrink-0 text-slate-400" aria-label={t("flotte.gerer")} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
