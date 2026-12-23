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

  return (
    <>
      <h1 className="text-2xl font-bold text-navy-900">Support</h1>
      <p className="mb-5 text-slate-500">Messages envoyés depuis la page Contact</p>
      <div className="mb-4 flex gap-2">
        {(["NOUVEAU", "TRAITE"] as const).map((s) => (
          <button key={s} className={s === statut ? bouton : boutonSecondaire} onClick={() => { setStatut(s); setPage(0); }}>
            {s === "NOUVEAU" ? "À traiter" : "Traités"}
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
            <p className="text-sm text-navy-700">{m.contact}{m.utilisateurId ? ` · compte n° ${m.utilisateurId}` : " · visiteur"}</p>
            <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{m.message}</p>
            {m.statut === "TRAITE" ? (
              <p className="mt-2 text-xs text-slate-500">Traité le {formatDate(m.traiteLe)}{m.noteAdmin ? ` · ${m.noteAdmin}` : ""}</p>
            ) : (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input className={inputClass} maxLength={1000} placeholder="Note interne (réponse donnée, suite…)"
                       value={notes[m.id] ?? ""} onChange={(e) => setNotes({ ...notes, [m.id]: e.target.value })} />
                <button className={bouton} onClick={async () => { await adminSupportApi.traiter(m.id, notes[m.id] ?? ""); await charger(); }}>
                  Marquer traité
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {liste?.contenu.length === 0 && <p className={`${carte} p-6 text-center text-slate-500`}>Aucun message</p>}
      {liste && <Pagination page={liste.page} totalPages={liste.totalPages} onPage={setPage} />}
    </>
  );
}
