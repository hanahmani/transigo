import axios, { AxiosError } from "axios";

export const TOKEN_KEY = "transigo_token";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8080/api",
});

// Ajoute automatiquement le JWT à chaque requête
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Transforme une erreur de l'API en message lisible pour l'utilisateur. */
export function messageErreur(err: unknown): string {
  if (err instanceof AxiosError) {
    if (!err.response) return "Serveur injoignable. Vérifiez que le backend est démarré.";
    const data = err.response.data as { message?: string; erreurs?: Record<string, string> } | undefined;
    if (data?.erreurs) return Object.values(data.erreurs).join(" · ");
    if (data?.message) return data.message;
  }
  return "Une erreur inattendue est survenue.";
}
