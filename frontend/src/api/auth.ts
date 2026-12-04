import { api } from "./client";
import type { Activite, AuthResponse, CodeEnvoye } from "../types";

export interface InscriptionClientData {
  prenom: string;
  nom: string;
  telephone: string;
  email: string;
  motDePasse: string;
}

export interface InscriptionTransporteurData {
  activites: Activite[];
  categories: number[];
  prenom: string;
  nom: string;
  adresse: string;
  ville: string;
  codePostal: string;
  zones: string[];
  societe: boolean;
  raisonSociale: string;
  matriculeFiscal: string;
  fax: string;
  registreCommerce: string;
  responsableAdministratif: string;
  telephone: string;
  email: string;
  motDePasse: string;
}

export const authApi = {
  inscriptionClient: (data: InscriptionClientData) =>
    api.post<CodeEnvoye>("/auth/inscription/client", data).then((r) => r.data),

  inscriptionTransporteur: (data: InscriptionTransporteurData) =>
    api.post<CodeEnvoye>("/auth/inscription/transporteur", data).then((r) => r.data),

  renvoyerCode: (telephone: string) =>
    api.post<CodeEnvoye>("/auth/inscription/renvoyer-code", { telephone }).then((r) => r.data),

  verifier: (telephone: string, code: string) =>
    api.post<AuthResponse>("/auth/inscription/verifier", { telephone, code }).then((r) => r.data),

  demandeMotDePasse: (telephone: string) =>
    api.post<CodeEnvoye>("/auth/mot-de-passe/demande", { telephone }).then((r) => r.data),

  reinitialiser: (telephone: string, code: string, nouveauMotDePasse: string) =>
    api.post<{ message: string }>("/auth/mot-de-passe/reinitialiser", { telephone, code, nouveauMotDePasse })
      .then((r) => r.data),
};

// ---------- Validations côté navigateur (le serveur revérifie tout) ----------

export const valide = {
  telephone: (v: string) => {
    let c = v.replace(/[\s.\-()]/g, "");
    if (c.startsWith("+216")) c = c.slice(4);
    else if (c.startsWith("00216")) c = c.slice(5);
    return /^[2-9]\d{7}$/.test(c);
  },
  email: (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
  motDePasse: (v: string) => /^(?=.*[A-Za-z])(?=.*\d).{8,100}$/.test(v),
  matricule: (v: string) => /^\d{7}\/?[A-Z](\/?[ABDNP]\/?[MPCNE]\/?\d{3})?$/.test(v.replace(/\s/g, "").toUpperCase()),
};
