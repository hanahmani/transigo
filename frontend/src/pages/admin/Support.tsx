import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { messageErreur } from "../../api/client";
import { adminSupportApi, type MessageSupport } from "../../api/support";
import { bouton, boutonSecondaire, carte, formatDate, inputClass, MessageErreur } from "../../components/ui";
import type { Page } from "../../types";
import { Pagination } from "../client/MesAnnonces";

/** Messages reçus par le formulaire de contact. La réponse se fait par téléphone ou e-mail ; la note garde une trace. */
export default function AdminSupport() {
  const { t } = useTranslation();
  const [statut, setStatut] = useState<"NOUVEAU" | "TRAITE">("NOUVEAU");
  const [page, setPage] = useState(0);
  const [liste, setListe] = useState<Page<MessageSupport> | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = () => adminSupportApi.lister(statut, page).then(setListe).catch((err) => setErreur(messageErreur(err)));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void charger(); }, [statut, page]);

  async function traiter(id: number) {
    setErreur(null);
    try {
      await adminSupportApi.traiter(id, notes[id] ?? "");
      await charger();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-navy-900">{t("admin.support.titre")}</h1>
      <p className="mb-5 text-slate-500">{t("admin.support.sousTitre")}</p>
      <div className="mb-4 flex gap-2">
        {(["NOUVEAU", "TRAITE"] as const).map((s) => (
          <button key={s} className={s === statut ? bouton : boutonSecondaire} onClick={() => { setStatut(s); setPage(0); }}>
            {t(`admin.support.onglets.${s}`)}
          </button>
        ))}
      </div>
      {erreur && <MessageErreur>{erreur}</MessageErreur>}
      <ul className="space-y-3">
        {liste?.contenu.map((m) => (
          <li key={m.id} className={`${carte} p-4`}>
            <div className="flex flex-wrap justify-between gap-2">
              <p className="font-semibold text-navy-900">{t(`contact.sujets.${m.sujet}`)} · {m.nom}</p>
              <p className="text-xs text-slate-500">{formatDate(m.creeLe)}</p>
            </div>
            <p className="text-sm text-navy-700">{m.contact}{" · "}{m.utilisateurId ? t("admin.support.compte", { id: m.utilisateurId }) : t("admin.support.visiteur")}</p>
            <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{m.message}</p>
            {m.statut === "TRAITE" ? (
              <p className="mt-2 text-xs text-slate-500">{t("admin.support.traiteLe", { date: formatDate(m.traiteLe) })}{m.noteAdmin ? ` · ${m.noteAdmin}` : ""}</p>
            ) : (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input className={inputClass} maxLength={1000} placeholder={t("admin.support.note")} aria-label={t("admin.support.note")}
                       value={notes[m.id] ?? ""} onChange={(e) => setNotes({ ...notes, [m.id]: e.target.value })} />
                <button className={bouton} onClick={() => traiter(m.id)}>
                  {t("admin.support.marquer")}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {liste?.contenu.length === 0 && <p className={`${carte} p-6 text-center text-slate-500`}>{t("admin.support.aucun")}</p>}
      {liste && <Pagination page={liste.page} totalPages={liste.totalPages} onPage={setPage} />}
    </>
  );
}
