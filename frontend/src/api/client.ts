import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import i18n from "../i18n";
import type { AuthResponse } from "../types";
import { formatPrix } from "../utils/prix";

/** Événement envoyé quand la session ne peut plus être renouvelée (le contexte déconnecte l'utilisateur). */
export const SESSION_EXPIREE = "transigo:session-expiree";
/** Événement envoyé quand le renouvellement rend un autre compte, connecté depuis un autre onglet (detail : AuthResponse). */
export const SESSION_CHANGEE = "transigo:session-changee";

/**
 * Le JWT d'accès (15 min) est gardé en mémoire uniquement, jamais dans localStorage.
 * Le refresh token (7 jours) est dans un cookie HttpOnly géré par le navigateur, donc commun à tous les onglets.
 */
let accessToken: string | null = null;
let utilisateurId: number | null = null;

export function setSession(session: AuthResponse | null) {
  accessToken = session?.token ?? null;
  utilisateurId = session?.utilisateur.id ?? null;
}

type Requete = InternalAxiosRequestConfig & { _rejouee?: boolean; _utilisateurId?: number | null };

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8080/api",
  withCredentials: true, // envoie le cookie du refresh token
});

api.interceptors.request.use((config: Requete) => {
  config.headers["Accept-Language"] = i18n.language; // messages de validation dans la langue de l'interface
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  config._utilisateurId ??= utilisateurId;
  return config;
});

/**
 * Un seul renouvellement à la fois entre tous les onglets : le serveur remplace le refresh token à chaque usage
 * et ferme toutes les sessions si l'ancien revient.
 */
function chacunSonTour<T>(fn: () => Promise<T>): Promise<T> {
  return navigator.locks ? navigator.locks.request("transigo-refresh", fn) as Promise<T> : fn();
}

// Un seul appel de renouvellement à la fois, même si plusieurs requêtes reçoivent un 401 en même temps
let refreshEnCours: Promise<AuthResponse | null> | null = null;

/** Demande un nouveau JWT grâce au cookie. Renvoie null si la session est terminée. */
export function rafraichirSession(): Promise<AuthResponse | null> {
  if (!refreshEnCours) {
    refreshEnCours = chacunSonTour(() => api.post<AuthResponse>("/auth/refresh", undefined, { timeout: 20_000 }))
      .then(({ data }) => {
        const autreCompte = utilisateurId !== null && utilisateurId !== data.utilisateur.id;
        setSession(data);
        if (autreCompte) window.dispatchEvent(new CustomEvent(SESSION_CHANGEE, { detail: data }));
        return data;
      })
      .catch(() => {
        setSession(null);
        return null;
      })
      .finally(() => {
        refreshEnCours = null;
      });
  }
  return refreshEnCours;
}

// JWT expiré -> on le renouvelle une fois, puis on rejoue la requête d'origine
api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const config = error.config as Requete | undefined;
    const routeAuth = config?.url?.startsWith("/auth/") ?? false;

    if (error.response?.status === 401 && config && !config._rejouee && !routeAuth) {
      config._rejouee = true;
      const session = await rafraichirSession();
      if (session?.token) {
        // Une requête préparée pour un compte ne doit jamais partir avec le compte d'un autre
        if (config._utilisateurId != null && config._utilisateurId !== session.utilisateur.id) return Promise.reject(error);
        config.headers.Authorization = `Bearer ${session.token}`;
        return api(config);
      }
      window.dispatchEvent(new Event(SESSION_EXPIREE));
    }
    return Promise.reject(error);
  },
);

/** Erreurs de validation du backend, par nom de champ ("marchandise.quantite" devient "quantite"). */
export function erreursChamps(err: unknown): Record<string, string> {
  if (!(err instanceof AxiosError)) return {};
  const { erreurs = {}, code } = (err.response?.data ?? {}) as { erreurs?: Record<string, string>; code?: string };
  return Object.fromEntries(Object.entries(erreurs).map(([chemin, message]) => {
    const champ = chemin.replace(/\[.*?\]/g, "").split(".").pop()!;
    if (code && i18n.exists(`erreursApi.${code}`)) return [champ, i18n.t(`erreursApi.${code}`)];
    // « doit être supérieur ou égal à 1 » ne dit pas de quel champ il s'agit : on ajoute son nom
    const cle = `champsApi.${champ}`;
    const incomplet = /^\p{Ll}/u.test(message) && i18n.exists(cle);
    return [champ, incomplet ? i18n.t("validation.duChamp", { champ: i18n.t(cle), message }) : message];
  }));
}

/** Les nombres joints à une erreur sont des montants dans sa devise : { disponible: 20 } devient « 20 DT ». */
function montants(details: Record<string, unknown> = {}): Record<string, unknown> {
  const { devise } = details;
  if (typeof devise !== "string") return details;
  return Object.fromEntries(Object.entries(details).map(([k, v]) => [k, typeof v === "number" ? formatPrix(v, devise, i18n.language) : v]));
}

/** Transforme une erreur de l'API en message lisible pour l'utilisateur. */
export function messageErreur(err: unknown): string {
  if (err instanceof AxiosError) {
    if (!err.response) return i18n.t("erreursApi.injoignable");
    const data = err.response.data as { message?: string; code?: string; erreurs?: Record<string, string>; details?: Record<string, unknown> } | undefined;
    if (data?.erreurs) return Object.values(erreursChamps(err)).join(" · ");
    if (data?.code && i18n.exists(`erreursApi.${data.code}`)) return i18n.t(`erreursApi.${data.code}`, montants(data.details));
    if (data?.message) return data.message;
  }
  return i18n.t("erreursApi.inattendue");
}

/** Code d'erreur métier renvoyé par l'API (ex. "TELEPHONE_NON_VERIFIE"), s'il y en a un. */
export function codeErreur(err: unknown): string | null {
  if (err instanceof AxiosError) {
    const data = err.response?.data as { code?: string } | undefined;
    return data?.code ?? null;
  }
  return null;
}

/** Valeurs jointes à une erreur métier (ex. le solde à confirmer). */
export function detailsErreur<T>(err: unknown): T | null {
  return err instanceof AxiosError ? ((err.response?.data as { details?: T } | undefined)?.details ?? null) : null;
}
