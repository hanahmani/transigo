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
  pays: string;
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

export interface Pays {
  code: string;          // ISO 3166-1, ex. "TN", "FR"
  nomFr: string;
  nomEn: string;
  indicatif: string;     // ex. "+216"
  devise: string;        // ex. "TND", "EUR"
  ue: boolean;           // membre de l'Union européenne
}

/** Subdivision d'un pays (pour l'instant : les gouvernorats tunisiens). */
export interface Region {
  code: string;
  paysCode: string;
  nomFr: string;
  nomEn: string;
}

export interface CategorieVehicule {
  id: number;
  code: string;
  activite: Activite;
  libelleFr: string;
  libelleEn: string;
  capaciteFr: string | null;
  capaciteEn: string | null;
  icone: string;
}

/** Drapeau emoji à partir du code ISO du pays ("FR" -> 🇫🇷). */
export function drapeau(code: string): string {
  return String.fromCodePoint(...code.toUpperCase().split("").map((c) => 127397 + c.charCodeAt(0)));
}

// ---------- Dossier transporteur ----------

export type TypeDocumentTransporteur = "PIECE_IDENTITE" | "PERMIS" | "LICENCE_TRANSPORT" | "REGISTRE_COMMERCE";
export type StatutDocument = "EN_ATTENTE" | "VALIDE" | "REFUSE";

export const libelleDocument: Record<TypeDocumentTransporteur, string> = {
  PIECE_IDENTITE: "Pièce d'identité (CIN, carte d'identité ou passeport)",
  PERMIS: "Permis de conduire",
  LICENCE_TRANSPORT: "Licence ou autorisation de transport",
  REGISTRE_COMMERCE: "Extrait du registre du commerce",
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
  pays: string;
  societe: boolean;
  raisonSociale: string | null;
  identifiantFiscal: string | null;
  registreCommerce: string | null;
  fax: string | null;
  responsableAdministratif: string | null;
  activites: Activite[];
  paysDesservis: Pays[];
  regions: Region[];
  categories: CategorieVehicule[];
  motifRefus: string | null;
  valideLe: string | null;
}

export interface Dossier {
  utilisateur: Utilisateur;
  profil: ProfilTransporteur;
  documents: DocumentTransporteur[];
  documentsRequis: { type: TypeDocumentTransporteur; expirationObligatoire: boolean; envoye: boolean }[];
  /** Au moins un véhicule avec ses trois documents envoyés. */
  vehiculeComplet: boolean;
  complet: boolean;
}

/** Documents personnels du transporteur tous envoyés (aucun refusé) — le véhicule est vérifié à part. */
export function documentsPersonnelsComplets(d: Dossier): boolean {
  return d.documentsRequis.every((r) => d.documents.some((doc) => doc.type === r.type && doc.statut !== "REFUSE"));
}

export interface TransporteurResume {
  id: number;
  prenom: string;
  nom: string;
  telephone: string | null;
  ville: string | null;
  pays: string;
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

export type TypeDocument = "CERTIFICAT_IMMATRICULATION" | "ASSURANCE" | "CONTROLE_TECHNIQUE";
export type EtatDocument = "MANQUANT" | "EN_ATTENTE" | "REFUSE" | "EXPIRE" | "EXPIRE_BIENTOT" | "VALIDE";
export type EtatVehicule = "CONFORME" | "EXPIRE_BIENTOT" | "A_COMPLETER" | "NON_CONFORME";

export type Equipement =
  | "HAYON_ELEVATEUR" | "CHARIOT_EMBARQUE" | "GROUPE_FRIGORIFIQUE" | "EQUIPEMENT_ADR" | "SANGLES_ARRIMAGE"
  | "MONTE_MEUBLE" | "COUVERTURES_PROTECTION" | "DIABLE"
  | "PLATEAU_INTEGRAL" | "TREUIL" | "CHARIOTS_DEPLACEMENT"
  | "CLIMATISATION" | "WIFI" | "ACCES_PMR" | "SOUTE_BAGAGES" | "MULTIMEDIA";

/** Équipements proposés selon l'activité (même règle que l'enum Equipement du backend). */
export const EQUIPEMENTS: Record<Activite, Equipement[]> = {
  MARCHANDISE: ["HAYON_ELEVATEUR", "CHARIOT_EMBARQUE", "GROUPE_FRIGORIFIQUE", "EQUIPEMENT_ADR", "SANGLES_ARRIMAGE"],
  DEMENAGEMENT: ["HAYON_ELEVATEUR", "MONTE_MEUBLE", "SANGLES_ARRIMAGE", "COUVERTURES_PROTECTION", "DIABLE"],
  REMORQUAGE: ["PLATEAU_INTEGRAL", "TREUIL", "CHARIOTS_DEPLACEMENT"],
  BUS: ["CLIMATISATION", "WIFI", "ACCES_PMR", "SOUTE_BAGAGES", "MULTIMEDIA"],
};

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
  categorie: CategorieVehicule;
  activite: Activite;
  pays: string;
  immatriculation: string;
  marque: string | null;
  modele: string | null;
  annee: number | null;
  capaciteTonnes: number | null;
  volumeM3: number | null;
  nbPlaces: number | null;
  equipements: Equipement[];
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

/** Les trois documents d'un véhicule (libellés dans les traductions : flotte.documents.*). */
export const documentsRequis: { type: TypeDocument; expiration: boolean }[] = [
  { type: "CERTIFICAT_IMMATRICULATION", expiration: false },
  { type: "ASSURANCE", expiration: true },
  { type: "CONTROLE_TECHNIQUE", expiration: true },
];
