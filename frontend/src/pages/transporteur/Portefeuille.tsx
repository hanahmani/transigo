import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Wallet } from "lucide-react";
import { messageErreur } from "../../api/client";
import { portefeuilleApi } from "../../api/portefeuille";
import { formatPrix } from "../../components/annonce/affichage";
import { carte, formatDate, formatNombre, MessageErreur } from "../../components/ui";
import type { MonPortefeuille } from "../../types";
import { Pagination } from "../client/MesAnnonces";

/** Solde prépayé du transporteur et historique des mouvements. */
export default function Portefeuille() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(0);
  const [donnees, setDonnees] = useState<MonPortefeuille | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    portefeuilleApi.monPortefeuille(page).then(setDonnees).catch((err) => setErreur(messageErreur(err)));
  }, [page]);

  if (!donnees) return erreur ? <MessageErreur>{erreur}</MessageErreur> : <p className="text-slate-500">{t("app.chargement")}</p>;
  const soldes = donnees.soldes.length ? donnees.soldes : [{ devise: "TND", solde: 0, reserve: 0, disponible: 0 }];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">{t("portefeuille.titre")}</h1>
        <p className="text-slate-500">{t("portefeuille.sousTitre")}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {soldes.map((s) => (
          <div key={s.devise} className="rounded-xl bg-navy-800 p-5 text-white">
            <p className="flex items-center gap-2 text-sm text-navy-100"><Wallet size={16} aria-hidden="true" /> {t("portefeuille.solde")}</p>
            <p className={`mt-2 text-3xl font-bold ${s.solde < 0 ? "text-red-300" : ""}`}>{formatPrix(s.solde, s.devise, i18n.language)}</p>
            <dl className="mt-4 space-y-1 border-t border-white/15 pt-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-navy-100">{t("portefeuille.reserve")}</dt>
                <dd className="shrink-0">{formatPrix(s.reserve, s.devise, i18n.language)}</dd>
              </div>
              <div className="flex justify-between gap-3 font-semibold">
                <dt>{t("portefeuille.disponible")}</dt>
                <dd className={`shrink-0 ${s.disponible < 0 ? "text-red-300" : ""}`}>{formatPrix(s.disponible, s.devise, i18n.language)}</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>

      <div className={`${carte} space-y-2 p-4 text-sm text-slate-600 sm:p-5`}>
        <p className="font-semibold text-navy-900">
          {Number(donnees.tauxCommission) === 0
            ? t("portefeuille.lancement")
            : t("portefeuille.commission", { taux: formatNombre(Number(donnees.tauxCommission)) })}
        </p>
        <p>{t("portefeuille.fonctionnement")}</p>
        <p>
          {t("portefeuille.recharge")}{" "}
          <Link to="/contact?sujet=RECHARGE_SOLDE" className="font-medium text-navy-700 underline">{t("portefeuille.demanderRecharge")}</Link>
        </p>
      </div>

      <section>
        <h2 className="mb-3 font-semibold text-navy-900">{t("portefeuille.historique")}</h2>
        {donnees.mouvements.contenu.length === 0 ? (
          <p className={`${carte} p-5 text-sm text-slate-500`}>{t("portefeuille.aucunMouvement")}</p>
        ) : (
          <ul className={`${carte} divide-y divide-slate-100`}>
            {donnees.mouvements.contenu.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="min-w-0">
                  <span className="block font-medium text-navy-900">{t(`portefeuille.types.${m.type}`)}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {formatDate(m.creeLe)}{m.reference ? ` · ${m.reference}` : ""}{m.motif ? ` · ${m.motif}` : ""}
                  </span>
                </span>
                <span className="shrink-0 text-end">
                  <span className={`block font-semibold ${m.montant < 0 ? "text-red-700" : "text-green-700"}`}>
                    {m.montant > 0 ? "+" : ""}{formatPrix(m.montant, m.devise, i18n.language)}
                  </span>
                  <span className="block text-xs text-slate-400">{formatPrix(m.soldeApres, m.devise, i18n.language)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={donnees.mouvements.page} totalPages={donnees.mouvements.totalPages} onPage={setPage} />
      </section>
    </div>
  );
}
