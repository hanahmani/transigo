// "max" : métadonnées complètes, nécessaires pour connaître le type du numéro (mobile, fixe, VoIP...).
import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";
import { api } from "./client";
import type { Activite, AuthResponse, CodeEnvoye } from "../types";

export interface InscriptionClientData {
  prenom: string;
  nom: string;
  pays: string;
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
  pays: string;
  paysDesservis: string[];
  regions: string[];
  societe: boolean;
  raisonSociale: string;
  identifiantFiscal: string;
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

/** Numéro saisi dans le pays choisi -> format international E.164 ("+33612345678"), ou null s'il est invalide. */
export function telephoneE164(numero: string, pays: string): string | null {
  try {
    const n = parsePhoneNumberFromString(numero, pays as CountryCode);
    if (!n || !n.isValid()) return null;
    // Même règle que le serveur : seul un mobile reçoit le code SMS.
    const type = n.getType();
    return type === "MOBILE" || type === "FIXED_LINE_OR_MOBILE" ? n.number : null;
  } catch {
    return null;
  }
}

/** Type d'identifiant fiscal attendu selon le pays de la société. */
export function typeIdentifiantFiscal(pays: string, ue: boolean): "matricule" | "tva" | "autre" {
  if (pays === "TN") return "matricule";
  return ue ? "tva" : "autre";
}

export const valide = {
  /** Numéro national (avec le pays choisi) ou international (+33...). */
  telephone: (v: string, pays = "TN") => telephoneE164(v, pays) !== null,
  email: (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
  motDePasse: (v: string) => /^(?=.*[A-Za-z])(?=.*\d).{8,100}$/.test(v),
  identifiantFiscal: (v: string, pays: string, ue: boolean) => {
    const brut = v.replace(/\s/g, "").toUpperCase();
    if (pays === "TN") return /^\d{7}\/?[A-Z](\/?[ABDNP]\/?[MPCNE]\/?\d{3})?$/.test(brut);
    let compact = brut.replace(/[.\-/]/g, "");
    if (ue) {
      const prefixe = pays === "GR" ? "EL" : pays;
      if (!compact.startsWith(prefixe)) compact = prefixe + compact;
      return /^[A-Z]{2}[0-9A-Z+*]{2,12}$/.test(compact);
    }
    return /^[A-Z0-9]{4,20}$/.test(compact);
  },
};
