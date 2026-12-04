export type Role = "ADMIN" | "CLIENT" | "TRANSPORTEUR";
export type StatutCompte = "EN_ATTENTE_OTP" | "EN_ATTENTE_VALIDATION" | "ACTIF" | "REFUSE" | "SUSPENDU";
export type Activite = "MARCHANDISE" | "REMORQUAGE" | "DEMENAGEMENT" | "BUS";

export const ACTIVITES: Activite[] = ["MARCHANDISE", "REMORQUAGE", "DEMENAGEMENT", "BUS"];

export interface Utilisateur {
  id: number;
  prenom: string;
  nom: string;
  email: string | null;
  telephone: string | null;
  telephoneVerifie: boolean;
  role: Role;
  statut: StatutCompte;
  langue: string;
  creeLe: string;
}

export interface AuthResponse {
  token: string | null;
  utilisateur: Utilisateur;
  message: string | null;
}

/** Réponse après l'envoi d'un code SMS. */
export interface CodeEnvoye {
  telephone: string;
  delaiRenvoi: number;
  message: string;
}

/** Page d'accueil après connexion : un transporteur non validé arrive sur son dossier. */
export function accueil(u: Utilisateur): string {
  if (u.role === "TRANSPORTEUR" && u.statut !== "ACTIF") return "/transporteur/dossier";
  return { ADMIN: "/admin", CLIENT: "/client", TRANSPORTEUR: "/transporteur" }[u.role];
}

export const libelleRole: Record<Role, string> = {
  ADMIN: "Administrateur",
  CLIENT: "Client",
  TRANSPORTEUR: "Transporteur",
};

export const libelleActivite: Record<Activite, string> = {
  MARCHANDISE: "Marchandise",
  REMORQUAGE: "Remorquage",
  DEMENAGEMENT: "Déménagement",
  BUS: "Bus",
};

// ---------- Listes de référence ----------

export interface Gouvernorat {
  code: string;
  nomFr: string;
  nomAr: string;
}

export interface CategorieVehicule {
  id: number;
  code: string;
  activite: Activite;
  libelleFr: string;
  libelleAr: string;
  capaciteFr: string | null;
  capaciteAr: string | null;
  icone: string;
}

// ---------- Dossier transporteur ----------

export type TypeDocumentTransporteur = "CIN" | "PERMIS" | "AUTORISATION_TRANSPORT" | "REGISTRE_COMMERCE";
export type StatutDocument = "EN_ATTENTE" | "VALIDE" | "REFUSE";

export const libelleDocument: Record<TypeDocumentTransporteur, string> = {
  CIN: "Carte d'identité (CIN)",
  PERMIS: "Permis de conduire",
  AUTORISATION_TRANSPORT: "Autorisation de transport",
  REGISTRE_COMMERCE: "Registre de commerce",
};

export interface DocumentTransporteur {
  id: number;
  type: TypeDocumentTransporteur;
  dateExpiration: string | null;
  statut: StatutDocument;
  nomFichier: string;
  taille: number;
  creeLe: string;
}

export interface ProfilTransporteur {
  adresse: string | null;
  ville: string | null;
  codePostal: string | null;
  societe: boolean;
  raisonSociale: string | null;
  matriculeFiscal: string | null;
  registreCommerce: string | null;
  fax: string | null;
  responsableAdministratif: string | null;
  activites: Activite[];
  zones: Gouvernorat[];
  categories: CategorieVehicule[];
  motifRefus: string | null;
  valideLe: string | null;
}

export interface Dossier {
  utilisateur: Utilisateur;
  profil: ProfilTransporteur;
  documents: DocumentTransporteur[];
  documentsRequis: { type: TypeDocumentTransporteur; expirationObligatoire: boolean; envoye: boolean }[];
  complet: boolean;
}

export interface TransporteurResume {
  id: number;
  prenom: string;
  nom: string;
  telephone: string | null;
  ville: string | null;
  raisonSociale: string | null;
  activites: Activite[];
  statut: StatutCompte;
  dossierComplet: boolean;
  creeLe: string;
}

export interface Page<T> {
  contenu: T[];
  page: number;
  taille: number;
  total: number;
  totalPages: number;
}

// ---------- Flotte (véhicules et leurs documents) ----------

export type TypeDocument = "CARTE_GRISE" | "ASSURANCE" | "VISITE_TECHNIQUE";
export type EtatDocument = "MANQUANT" | "EN_ATTENTE" | "REFUSE" | "EXPIRE" | "EXPIRE_BIENTOT" | "VALIDE";
export type EtatVehicule = "CONFORME" | "EXPIRE_BIENTOT" | "A_COMPLETER" | "NON_CONFORME";

export interface TypeVehicule {
  id: number;
  libelle: string;
  description: string | null;
  actif: boolean;
}

export interface DocumentVehicule {
  id: number;
  type: TypeDocument;
  dateExpiration: string | null;
  statut: StatutDocument;
  motifRefus: string | null;
  nomFichier: string;
  taille: number;
  etat: EtatDocument;
  creeLe: string;
}

export interface Vehicule {
  id: number;
  immatriculation: string;
  type: TypeVehicule;
  marque: string | null;
  modele: string | null;
  annee: number | null;
  capaciteTonnes: number;
  volumeM3: number | null;
  disponible: boolean;
  etatConformite: EtatVehicule;
  utilisable: boolean;
  documents: DocumentVehicule[];
  creeLe: string;
}

export interface DocumentEnAttente {
  document: DocumentVehicule;
  vehiculeId: number;
  immatriculation: string;
  transporteur: string;
  entreprise: string | null;
}

export const documentsRequis: { type: TypeDocument; libelle: string; expiration: boolean }[] = [
  { type: "CARTE_GRISE", libelle: "Carte grise", expiration: false },
  { type: "ASSURANCE", libelle: "Attestation d'assurance", expiration: true },
  { type: "VISITE_TECHNIQUE", libelle: "Visite technique", expiration: true },
];

/** Libellés des documents de véhicule (à ne pas confondre avec libelleDocument, documents du transporteur). */
export const libelleDocumentVehicule = Object.fromEntries(
  documentsRequis.map((d) => [d.type, d.libelle]),
) as Record<TypeDocument, string>;
