import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { annoncesApi } from "../../api/annonces";
import { messageErreur } from "../../api/client";
import { CarteAnnonce } from "../../components/annonce/affichage";
import { bouton, boutonSecondaire, carte, MessageErreur } from "../../components/ui";
import type { Annonce, OngletAnnonces, Page } from "../../types";

const ONGLETS: OngletAnnonces[] = ["OUVERTES", "CONFIRMEES", "TERMINEES", "ARCHIVEES"];

export default function MesAnnonces() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const onglet = (ONGLETS as string[]).includes(params.get("onglet") ?? "") ? (params.get("onglet") as OngletAnnonces) : "OUVERTES";
  const [page, setPage] = useState(0);
  const [resultat, setResultat] = useState<Page<Annonce> | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    setResultat(null);
    setErreur(null);
    annoncesApi.mesAnnonces(onglet, page).then(setResultat).catch((err) => setErreur(messageErreur(err)));
  }, [onglet, page]);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">{t("annonces.mes.titre")}</h1>
          <p className="text-slate-500">{t("annonces.mes.sousTitre")}</p>
        </div>
        <Link to="/client/annonces/nouvelle" className={`${bouton} inline-flex items-center gap-1.5`}>
          <Plus size={18} aria-hidden="true" /> {t("annonces.nouvelle.bouton")}
        </Link>
      </div>

      <div role="tablist" className="-mx-4 mb-5 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200 px-4 sm:mx-0 sm:px-0">
        {ONGLETS.map((o) => (
          <button key={o} role="tab" aria-selected={o === onglet}
                  onClick={() => { setParams({ onglet: o }); setPage(0); }}
                  className={`-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium transition ${
                    o === onglet ? "border-brand-500 text-navy-900" : "border-transparent text-slate-500 hover:text-navy-700"
                  }`}>
            {t(`annonces.mes.onglets.${o}`)}
          </button>
        ))}
      </div>

      {erreur && <MessageErreur>{erreur}</MessageErreur>}
      {!resultat && !erreur && <p className="text-slate-500">{t("app.chargement")}</p>}

      {resultat?.contenu.length === 0 && (
        <div className={`${carte} px-6 py-10 text-center`}>
          <p className="font-semibold text-navy-900">{t(`annonces.mes.vide.${onglet}`)}</p>
          {onglet === "OUVERTES" && (
            <>
              <p className="mt-1 mb-6 text-slate-500">{t("annonces.mes.videTexte")}</p>
              <Link to="/client/annonces/nouvelle" className={bouton}>{t("annonces.nouvelle.bouton")}</Link>
            </>
          )}
        </div>
      )}

      {resultat && resultat.contenu.length > 0 && (
        <div className="space-y-3">
          {resultat.contenu.map((a) => <CarteAnnonce key={a.id} annonce={a} lien={`/client/annonces/${a.id}`} />)}
          <Pagination page={resultat.page} totalPages={resultat.totalPages} onPage={setPage} />
        </div>
      )}
    </>
  );
}

export function Pagination({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  const { t } = useTranslation();
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3 pt-2 text-sm">
      <button className={boutonSecondaire} disabled={page === 0} onClick={() => onPage(page - 1)}>{t("annonces.precedent")}</button>
      <span className="text-slate-500">{page + 1} / {totalPages}</span>
      <button className={boutonSecondaire} disabled={page + 1 >= totalPages} onClick={() => onPage(page + 1)}>{t("annonces.suivant")}</button>
    </div>
  );
}
