import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { notificationsApi } from "../api/notifications";
import { quand, texteNotification } from "../components/Notifications";
import { boutonSecondaire, carte } from "../components/ui";
import type { Notification } from "../types";

export default function Notifications() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [liste, setListe] = useState<Notification[] | null>(null);
  const [nonLues, setNonLues] = useState(0);

  useEffect(() => {
    notificationsApi.lister().then((r) => { setListe(r.notifications); setNonLues(r.nonLues); }).catch(() => setListe([]));
  }, []);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy-900">{t("notifications.titre")}</h1>
        {nonLues > 0 && (
          <button className={boutonSecondaire}
                  onClick={async () => { await notificationsApi.toutMarquerLu(); setNonLues(0); setListe((l) => l?.map((n) => ({ ...n, lue: true })) ?? null); }}>
            {t("notifications.toutLu")}
          </button>
        )}
      </div>
      {liste === null && <p className="text-slate-500">{t("app.chargement")}</p>}
      {liste?.length === 0 && <p className={`${carte} p-6 text-center text-slate-500`}>{t("notifications.aucune")}</p>}
      {liste && liste.length > 0 && (
        <ul className={`${carte} divide-y divide-slate-100`}>
          {liste.map((n) => (
            <li key={n.id}>
              <button className={`flex w-full gap-3 px-4 py-3.5 text-start text-sm transition hover:bg-slate-50 ${n.lue ? "" : "bg-brand-50/40"}`}
                      onClick={async () => { if (!n.lue) await notificationsApi.marquerLue(n.id).catch(() => undefined); if (n.lien) navigate(n.lien); }}>
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.lue ? "bg-transparent" : "bg-brand-500"}`} aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-navy-900">{texteNotification(n, t, i18n.language)}</span>
                  <span className="block text-xs text-slate-400">{quand(n.creeLe, i18n.language)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
