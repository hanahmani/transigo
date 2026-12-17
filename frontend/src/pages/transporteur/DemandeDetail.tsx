import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { Lock } from "lucide-react";
import { filApi } from "../../api/annonces";
import { messageErreur } from "../../api/client";
import { DetailsService, Trajet } from "../../components/annonce/affichage";
import { CarteTrajet } from "../../components/annonce/CarteTrajet";
import { iconeActivite } from "../../components/auth/AuthUI";
import { bouton, carte, MessageErreur } from "../../components/ui";
import type { Annonce } from "../../types";

export default function DemandeDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [annonce, setAnnonce] = useState<Annonce | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    filApi.detail(Number(id)).then(setAnnonce).catch((err) => setErreur(messageErreur(err)));
  }, [id]);

  if (!annonce) {
    return (
      <div className="space-y-4">
        <Link to="/transporteur/demandes" className="text-sm text-navy-700 hover:underline">← {t("annonces.fil.titre")}</Link>
        {erreur ? <MessageErreur>{erreur}</MessageErreur> : <p className="text-slate-500">{t("app.chargement")}</p>}
      </div>
    );
  }

  const Icone = iconeActivite[annonce.activite];
  const surPlace = annonce.details.remorquage?.service === "DEPANNAGE_SUR_PLACE";

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link to="/transporteur/demandes" className="text-sm text-navy-700 hover:underline">← {t("annonces.fil.titre")}</Link>
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-700"><Icone size={22} aria-hidden="true" /></span>
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-navy-900 sm:text-2xl">{t(`annonces.services.${annonce.activite}`)}</h1>
          <p className="text-sm text-slate-500">{t("annonces.detail.client", { client: annonce.client })}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <CarteTrajet depart={annonce.depart} arrivee={surPlace ? null : annonce.arrivee} className="h-56 sm:h-72" />
          <div className={`${carte} p-4 sm:p-5`}><Trajet annonce={annonce} /></div>
          <div className={`${carte} px-4 py-2 sm:px-5`}><DetailsService annonce={annonce} /></div>
        </div>
        <div className="lg:col-span-2">
          <div className={`${carte} space-y-3 p-4 sm:p-5`}>
            <button className={`${bouton} w-full`} disabled title={t("annonces.detail.offreBientot")}>
              {t("annonces.detail.envoyerOffre")}
            </button>
            <p className="text-xs text-slate-500">{t("annonces.detail.offreBientot")}</p>
            <p className="flex gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <Lock size={14} className="mt-0.5 shrink-0" aria-hidden="true" /> {t("annonces.detail.coordonnees")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
