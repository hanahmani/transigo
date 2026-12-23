import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import i18n from "../i18n";
import type { AuthResponse } from "../types";

/** Événement envoyé quand la session ne peut plus être renouvelée (le contexte déconnecte l'utilisateur). */
export const SESSION_EXPIREE = "transigo:session-expiree";

/**
 * Le JWT d'accès (15 min) est gardé en mémoire uniquement, jamais dans localStorage.
 * Le refresh token (7 jours) est dans un cookie HttpOnly géré par le navigateur.
 */
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8080/api",
  withCredentials: true, // envoie le cookie du refresh token
});

api.interceptors.request.use((config) => {
  config.headers["Accept-Language"] = i18n.language; // messages de validation dans la langue de l'interface
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

// Un seul appel de renouvellement à la fois, même si plusieurs requêtes reçoivent un 401 en même temps
let refreshEnCours: Promise<AuthResponse | null> | null = null;

/** Demande un nouveau JWT grâce au cookie. Renvoie null si la session est terminée. */
export function rafraichirSession(): Promise<AuthResponse | null> {
  if (!refreshEnCours) {
    refreshEnCours = api
      .post<AuthResponse>("/auth/refresh")
      .then((res) => {
        setAccessToken(res.data.token);
        return res.data;
      })
      .catch(() => {
        setAccessToken(null);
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
    const config = error.config as (InternalAxiosRequestConfig & { _rejouee?: boolean }) | undefined;
    const routeAuth = config?.url?.startsWith("/auth/") ?? false;

    if (error.response?.status === 401 && config && !config._rejouee && !routeAuth) {
      config._rejouee = true;
      const session = await rafraichirSession();
      if (session?.token) {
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
  const erreurs = (err.response?.data as { erreurs?: Record<string, string> } | undefined)?.erreurs ?? {};
  return Object.fromEntries(Object.entries(erreurs).map(([chemin, message]) => {
    const champ = chemin.replace(/\[.*?\]/g, "").split(".").pop()!;
    // « doit être supérieur ou égal à 1 » ne dit pas de quel champ il s'agit : on ajoute son nom
    const cle = `champsApi.${champ}`;
    const incomplet = /^\p{Ll}/u.test(message) && i18n.exists(cle);
    return [champ, incomplet ? i18n.t("validation.duChamp", { champ: i18n.t(cle), message }) : message];
  }));
}

/** Transforme une erreur de l'API en message lisible pour l'utilisateur. */
export function messageErreur(err: unknown): string {
  if (err instanceof AxiosError) {
    if (!err.response) return i18n.t("erreursApi.injoignable");
    const data = err.response.data as { message?: string; code?: string; erreurs?: Record<string, string> } | undefined;
    if (data?.erreurs) return Object.values(erreursChamps(err)).join(" · ");
    if (data?.code && i18n.exists(`erreursApi.${data.code}`)) return i18n.t(`erreursApi.${data.code}`);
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
