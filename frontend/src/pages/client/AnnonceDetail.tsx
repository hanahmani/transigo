import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useParams } from "react-router-dom";
import { Hourglass } from "lucide-react";
import { annoncesApi } from "../../api/annonces";
import { messageErreur } from "../../api/client";
import { BadgeStatutAnnonce, DetailsService, Trajet } from "../../components/annonce/affichage";
import { CarteTrajet } from "../../components/annonce/CarteTrajet";
import { iconeActivite } from "../../components/auth/AuthUI";
import { boutonDanger, boutonSecondaire, carte, MessageErreur, MessageSucces } from "../../components/ui";
import type { Annonce } from "../../types";

export default function AnnonceDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const location = useLocation();
  const [annonce, setAnnonce] = useState<Annonce | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [confirmer, setConfirmer] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const publiee = (location.state as { publiee?: boolean } | null)?.publiee;

  useEffect(() => {
    annoncesApi.detail(Number(id)).then(setAnnonce).catch((err) => setErreur(messageErreur(err)));
  }, [id]);

  async function annuler() {
    setEnvoi(true);
    try {
      setAnnonce(await annoncesApi.annuler(Number(id)));
      setConfirmer(false);
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  if (!annonce) return erreur ? <MessageErreur>{erreur}</MessageErreur> : <p className="text-slate-500">{t("app.chargement")}</p>;

  const Icone = iconeActivite[annonce.activite];
  const surPlace = annonce.details.remorquage?.service === "DEPANNAGE_SUR_PLACE";
  const ouverte = annonce.statut === "PUBLIEE" || annonce.statut === "OFFRES_RECUES";

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link to="/client/annonces" className="text-sm text-navy-700 hover:underline">← {t("annonces.mes.titre")}</Link>
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-700"><Icone size={22} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-navy-900 sm:text-2xl">{t(`annonces.services.${annonce.activite}`)}</h1>
          <p className="text-sm text-slate-500">{t("annonces.detail.reference", { id: annonce.id })}</p>
        </div>
        <BadgeStatutAnnonce statut={annonce.statut} />
      </div>

      {publiee && <MessageSucces>{t("annonces.detail.publiee")}</MessageSucces>}
      {erreur && <MessageErreur>{erreur}</MessageErreur>}

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <CarteTrajet depart={annonce.depart} arrivee={surPlace ? null : annonce.arrivee} className="h-56 sm:h-72" />
          <div className={`${carte} p-4 sm:p-5`}><Trajet annonce={annonce} /></div>
          <div className={`${carte} px-4 py-2 sm:px-5`}><DetailsService annonce={annonce} /></div>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className={`${carte} p-4 sm:p-5`}>
            <h2 className="font-semibold text-navy-900">{t("annonces.detail.offres")}</h2>
            {ouverte ? (
              <div className="mt-3 flex gap-3 text-sm text-slate-600">
                <Hourglass size={20} className="shrink-0 text-brand-500" aria-hidden="true" />
                <p>{t("annonces.detail.attenteOffres")}</p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">{t(`annonces.detail.etat.${annonce.statut}`, { defaultValue: "" })}</p>
            )}
          </div>

          {ouverte && (
            <div className={`${carte} p-4 sm:p-5`}>
              {!confirmer ? (
                <button className={`${boutonSecondaire} w-full`} onClick={() => setConfirmer(true)}>{t("annonces.detail.annuler")}</button>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-slate-600">{t("annonces.detail.confirmerAnnulation")}</p>
                  <div className="flex gap-2">
                    <button className={`${boutonSecondaire} flex-1`} onClick={() => setConfirmer(false)}>{t("annonces.detail.garder")}</button>
                    <button className={`${boutonDanger} flex-1`} disabled={envoi} onClick={annuler}>{t("annonces.detail.oui")}</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
