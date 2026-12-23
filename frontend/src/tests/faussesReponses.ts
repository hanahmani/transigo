import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { api } from "../api/client";

export interface Appel { methode: string; url: string; corps: any; jeton: string | undefined; params: Record<string, unknown> | undefined }
type Reponse = { status?: number; data?: unknown };

/** Simule l'API : `repondre` reçoit chaque appel ; les appels sont aussi renvoyés pour vérification. */
export function simulerApi(repondre: (a: Appel) => Reponse): Appel[] {
  const appels: Appel[] = [];
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const appel = {
      methode: config.method!, url: config.url!, corps: config.data ? JSON.parse(config.data) : null,
      jeton: config.headers.Authorization as string | undefined, params: config.params,
    };
    appels.push(appel);
    const { status = 200, data = null } = repondre(appel);
    const reponse = { status, data, config, headers: {}, statusText: "" } as AxiosResponse;
    if (status >= 400) throw new AxiosError("refus", undefined, config, undefined, reponse);
    return reponse;
  };
  return appels;
}
