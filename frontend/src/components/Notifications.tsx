import { useCallback, useEffect, useRef, useState } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import { NOTIFICATIONS_LUES, notificationsApi } from "../api/notifications";
import { formatPrix } from "./annonce/affichage";
import type { Notification } from "../types";

/** « Attestation d'assurance » devient « attestation d'assurance » au milieu d'une phrase. */
const enMinuscule = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Texte d'une notification, construit dans la langue de l'utilisateur à partir de son type et de ses données. */
export function texteNotification(n: Notification, t: TFunction, langue: string): string {
  const d = n.donnees;
  let type = n.type;
  if (type === "NOUVELLE_ANNONCE" && (!d.arrivee || d.arrivee === d.depart)) type = "NOUVELLE_ANNONCE_UN_LIEU";
  if (type === "SOLDE_MODIFIE" && Number(d.montant) < 0) type = "SOLDE_DEBITE";
  return t(`notifications.types.${type}`, {
    ...d,
    service: d.activite ? t(`annonces.services.${d.activite}`) : "",
    document: d.document ? enMinuscule(t(`flotte.documents.${d.document}`)) : "",
    prix: d.prix && d.devise ? formatPrix(Number(d.prix), d.devise, langue) : "",
    montant: d.montant && d.devise ? formatPrix(Math.abs(Number(d.montant)), d.devise, langue) : "",
    solde: d.solde && d.devise ? formatPrix(Number(d.solde), d.devise, langue) : "",
    defaultValue: "",
  });
}

export function quand(iso: string, langue: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  const rtf = new Intl.RelativeTimeFormat(langue, { numeric: "auto" });
  if (minutes < 60) return rtf.format(-minutes, "minute");
  if (minutes < 60 * 24) return rtf.format(-Math.round(minutes / 60), "hour");
  return rtf.format(-Math.round(minutes / 1440), "day");
}

/** Liste et nombre de non lues, tenus à jour quand une notification est lue n'importe où dans la page. */
export function useNotifications() {
  const [liste, setListe] = useState<Notification[] | null>(null);
  const [nonLues, setNonLues] = useState(0);
  const lectures = useRef(0);

  /** Ignore une réponse partie avant une lecture : elle contiendrait l'ancien nombre. */
  const siAJour = useCallback(<T,>(appel: Promise<T>, suite: (r: T) => void) => {
    const avant = lectures.current;
    return appel.then((r) => { if (avant === lectures.current) suite(r); });
  }, []);

  const compter = useCallback(() => {
    siAJour(notificationsApi.nonLues(), setNonLues).catch(() => undefined);
  }, [siAJour]);

  const charger = useCallback(() => {
    siAJour(notificationsApi.lister(), (r) => { setListe(r.notifications); setNonLues(r.nonLues); }).catch(() => setListe([]));
  }, [siAJour]);

  useEffect(() => {
    const surLecture = (e: Event) => {
      const id = (e as CustomEvent<number | null>).detail;
      lectures.current += 1;
      setNonLues((n) => (id === null ? 0 : Math.max(0, n - 1)));
      setListe((l) => l?.map((n) => (id === null || n.id === id ? { ...n, lue: true } : n)) ?? null);
    };
    window.addEventListener(NOTIFICATIONS_LUES, surLecture);
    return () => window.removeEventListener(NOTIFICATIONS_LUES, surLecture);
  }, []);

  return { liste, nonLues, compter, charger };
}

/** Cloche de l'en-tête : nombre de notifications non lues (mis à jour chaque minute) et dernières notifications. */
export function Cloche() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { liste, nonLues, compter, charger } = useNotifications();
  const [ouvert, setOuvert] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    compter();
    const minuteur = setInterval(compter, 60_000);
    return () => clearInterval(minuteur);
  }, [compter, location.pathname]);

  useEffect(() => {
    if (!ouvert) return;
    charger();
    const fermer = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOuvert(false); };
    document.addEventListener("mousedown", fermer);
    return () => document.removeEventListener("mousedown", fermer);
  }, [ouvert, charger]);

  async function ouvrir(n: Notification) {
    setOuvert(false);
    if (!n.lue) await notificationsApi.marquerLue(n.id).catch(() => undefined);
    if (n.lien) navigate(n.lien);
  }

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert}
              aria-label={t("notifications.titre") + (nonLues ? ` (${nonLues})` : "")}
              className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-navy-100 md:h-9 md:w-9 transition hover:bg-white/10 hover:text-white">
        <Bell size={20} />
        {nonLues > 0 && (
          <span className="absolute end-0.5 top-0.5 md:-end-0.5 md:-top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1 text-[11px] font-bold text-white">
            {nonLues > 9 ? "9+" : nonLues}
          </span>
        )}
      </button>
      {ouvert && (
        <div className="fixed inset-x-2 top-16 z-[2000] overflow-hidden rounded-xl bg-white text-slate-700 shadow-xl ring-1 ring-black/10 sm:absolute sm:inset-x-auto sm:end-0 sm:top-auto sm:mt-2 sm:w-80">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="font-semibold text-navy-900">{t("notifications.titre")}</p>
            {nonLues > 0 && (
              <button className="text-xs text-navy-700 hover:underline"
                      onClick={() => void notificationsApi.toutMarquerLu().catch(() => undefined)}>
                {t("notifications.toutLu")}
              </button>
            )}
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {liste === null && <li className="px-4 py-6 text-center text-sm text-slate-400">{t("app.chargement")}</li>}
            {liste?.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-400">{t("notifications.aucune")}</li>}
            {liste?.slice(0, 8).map((n) => (
              <li key={n.id}>
                <button onClick={() => ouvrir(n)} className={`flex w-full gap-3 px-4 py-3 text-start text-sm transition hover:bg-slate-50 ${n.lue ? "" : "bg-brand-50/40"}`}>
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.lue ? "bg-transparent" : "bg-brand-500"}`} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-navy-900">{texteNotification(n, t, i18n.language)}</span>
                    <span className="block text-xs text-slate-400">{quand(n.creeLe, i18n.language)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Link to="/notifications" onClick={() => setOuvert(false)}
                className="block border-t border-slate-100 px-4 py-2.5 text-center text-sm font-medium text-navy-700 hover:bg-slate-50">
            {t("notifications.toutes")}
          </Link>
        </div>
      )}
    </div>
  );
}
