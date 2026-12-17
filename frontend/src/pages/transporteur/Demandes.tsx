import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import { filApi, type FiltresFil } from "../../api/annonces";
import { messageErreur } from "../../api/client";
import { CarteAnnonce } from "../../components/annonce/affichage";
import { bouton, carte, inputClass, MessageErreur } from "../../components/ui";
import type { Annonce, FilInfo, Page } from "../../types";
import { Pagination } from "../client/MesAnnonces";

const DISTANCES = [50, 100, 300, 600];

/** Fil des annonces compatibles avec la flotte et les zones du transporteur. */
export default function Demandes() {
  const { t } = useTranslation();
  const [info, setInfo] = useState<FilInfo | null>(null);
  const [filtres, setFiltres] = useState<FiltresFil>({});
  const [page, setPage] = useState(0);
  const [resultat, setResultat] = useState<Page<Annonce> | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    filApi.info().then(setInfo).catch((err) => setErreur(messageErreur(err)));
  }, []);

  useEffect(() => {
    setResultat(null);
    filApi.lister(filtres, page).then(setResultat).catch((err) => setErreur(messageErreur(err)));
  }, [filtres, page]);

  const filtrer = (f: FiltresFil) => { setFiltres(f); setPage(0); };

  return (
    <>
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-navy-900">{t("annonces.fil.titre")}</h1>
        <p className="text-slate-500">{t("annonces.fil.sousTitre")}</p>
      </div>

      {info && !info.vehiculeUtilisable && (
        <div className={`${carte} mb-5 p-5`}>
          <p className="font-semibold text-navy-900">{t("annonces.fil.aucunVehicule")}</p>
          <p className="mt-1 mb-4 text-sm text-slate-500">{t("annonces.fil.aucunVehiculeTexte")}</p>
          <Link to="/transporteur/vehicules" className={bouton}>{t("app.maFlotte")}</Link>
        </div>
      )}

      {info?.vehiculeUtilisable && (
        <div className={`${carte} mb-5 grid grid-cols-2 gap-3 p-3 sm:grid-cols-4 sm:p-4`}>
          <span className="col-span-2 flex items-center gap-2 text-sm font-medium text-navy-900 sm:col-span-4">
            <SlidersHorizontal size={16} aria-hidden="true" /> {t("annonces.fil.filtres")}
          </span>
          <label className="col-span-2 block sm:col-span-1">
            <span className="mb-1 block text-xs text-slate-500">{t("annonces.fil.service")}</span>
            <select className={inputClass} value={filtres.activite ?? ""}
                    onChange={(e) => filtrer({ ...filtres, activite: (e.target.value || undefined) as FiltresFil["activite"] })}>
              <option value="">{t("annonces.fil.tous")}</option>
              {info.activites.map((a) => <option key={a} value={a}>{t(`annonces.services.${a}`)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-slate-500">{t("annonces.fil.jusquau")}</span>
            <input type="date" className={inputClass} value={filtres.dateMax ?? ""}
                   onChange={(e) => filtrer({ ...filtres, dateMax: e.target.value || undefined })} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-slate-500">{t("annonces.fil.distanceMax")}</span>
            <select className={inputClass} value={filtres.distanceMax ?? ""}
                    onChange={(e) => filtrer({ ...filtres, distanceMax: e.target.value ? Number(e.target.value) : undefined })}>
              <option value="">{t("annonces.fil.toutes")}</option>
              {DISTANCES.map((d) => <option key={d} value={d}>≤ {d} km</option>)}
            </select>
          </label>
        </div>
      )}

      {erreur && <MessageErreur>{erreur}</MessageErreur>}
      {info?.vehiculeUtilisable && !resultat && !erreur && <p className="text-slate-500">{t("app.chargement")}</p>}

      {info?.vehiculeUtilisable && resultat?.contenu.length === 0 && (
        <div className={`${carte} px-6 py-10 text-center`}>
          <p className="font-semibold text-navy-900">{t("annonces.fil.vide")}</p>
          <p className="mt-1 text-sm text-slate-500">{t("annonces.fil.videTexte")}</p>
        </div>
      )}

      {resultat && resultat.contenu.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm text-slate-500">{t("annonces.fil.total", { count: resultat.total })}</p>
          {resultat.contenu.map((a) => (
            <CarteAnnonce key={a.id} annonce={a} lien={`/transporteur/demandes/${a.id}`} statut={false} />
          ))}
          <Pagination page={resultat.page} totalPages={resultat.totalPages} onPage={setPage} />
        </div>
      )}
    </>
  );
}
