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
export type EtatVehicule = "CONFORME" | "EXPIRE_BIENTOT" | "EN_VERIFICATION" | "A_COMPLETER" | "NON_CONFORME";

export type Equipement =
  | "HAYON_ELEVATEUR" | "CHARIOT_EMBARQUE" | "GROUPE_FRIGORIFIQUE" | "EQUIPEMENT_ADR" | "SANGLES_ARRIMAGE"
  | "MONTE_MEUBLE" | "COUVERTURES_PROTECTION" | "DIABLE"
  | "PLATEAU_INTEGRAL" | "TREUIL" | "CHARIOTS_DEPLACEMENT"
  | "CLIMATISATION" | "WIFI" | "ACCES_PMR" | "SOUTE_BAGAGES" | "MULTIMEDIA";

/** Le transporteur a quelque chose à faire : document manquant, refusé, expiré ou à renouveler. */
export const vehiculeATraiter = (v: { etatConformite: EtatVehicule }) =>
  v.etatConformite !== "CONFORME" && v.etatConformite !== "EN_VERIFICATION";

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
  transporteurId: number;
  /** Prénom et nom. */
  transporteur: string;
  /** Raison sociale, pour une société. */
  entreprise: string | null;
}

/** Les trois documents d'un véhicule (libellés dans les traductions : flotte.documents.*). */
export const documentsRequis: { type: TypeDocument; expiration: boolean }[] = [
  { type: "CERTIFICAT_IMMATRICULATION", expiration: false },
  { type: "ASSURANCE", expiration: true },
  { type: "CONTROLE_TECHNIQUE", expiration: true },
];

// ---------- Annonces (demandes de transport) ----------

export type StatutAnnonce =
  | "BROUILLON" | "PUBLIEE" | "OFFRES_RECUES" | "CONFIRMEE" | "EN_COURS" | "LIVREE" | "CLOTUREE" | "ANNULEE" | "EXPIREE";
export type OngletAnnonces = "OUVERTES" | "CONFIRMEES" | "A_CLOTURER" | "TERMINEES" | "ARCHIVEES";

/** Listes fermées des formulaires (mêmes valeurs que tn.transigo.annonce.Listes). Libellés : annonces.listes.* */
export const LISTES = {
  nature: ["COLIS_PALETTES", "ALIMENTAIRE", "MATERIAUX_CONSTRUCTION", "PRODUITS_CHIMIQUES", "PIECES_RECHANGE",
    "MARCHANDISE_GENERALE", "REFRIGEREE", "DANGEREUSE_ADR", "GRANDE_VALEUR", "VRAC_SOLIDE", "VRAC_LIQUIDE"],
  conditionnement: ["PALETTES", "CARTONS", "SACS", "FUTS_BIDONS", "VRAC", "PIECES_UNITAIRES", "AUTRE"],
  optionMarchandise: ["HAYON", "QUAI_CHARGEMENT", "CHARIOT_ELEVATEUR", "PALETTISE", "FRAGILE", "ADR", "TEMPERATURE_DIRIGEE"],
  biens: ["QUELQUES_MEUBLES", "STUDIO", "DEUX_PIECES", "TROIS_PIECES", "QUATRE_PIECES_PLUS", "MAISON", "BUREAU"],
  contenu: ["CARTONS_EFFETS", "MEUBLES", "ELECTROMENAGER", "MATERIEL_BUREAU", "FRAGILE_OEUVRES"],
  optionDemenagement: ["PORTEURS", "MONTE_MEUBLE", "DEMONTAGE_REMONTAGE", "CARTONS_EMBALLAGE", "OBJETS_LOURDS_FRAGILES"],
  serviceRemorquage: ["REMORQUAGE", "DEPANNAGE_SUR_PLACE", "TRANSPORT_VEHICULE"],
  vehiculeRemorque: ["VOITURE", "SUV_4X4", "UTILITAIRE", "MOTO", "CAMPING_CAR", "POIDS_LOURD",
    "TRACTEUR_AGRICOLE", "ENGIN_BTP", "CHARIOT_ELEVATEUR", "GROUPE_ELECTROGENE", "NACELLE"],
  contrainte: ["PLATEAU_INTEGRAL", "ROUES_BLOQUEES_SANS_CLE", "SOUS_SOL", "ACCIDENTE"],
  voyage: ["TRANSFERT", "NAVETTE_URBAINE", "INTERURBAIN", "EXCURSION", "EVENEMENT", "VOYAGE_ORGANISE",
    "PERSONNEL_ENTREPRISE", "TRANSPORT_SCOLAIRE", "AUTRE"],
  optionBus: ["ATTENTE_SUR_PLACE", "BAGAGES_VOLUMINEUX", "CLIMATISATION", "CHAUFFAGE", "WIFI_MULTIMEDIA", "ACCES_PMR", "SORTIE_SCOLAIRE"],
} as const;
export type Liste = keyof typeof LISTES;
export type ValeurListe<L extends Liste> = (typeof LISTES)[L][number];

export interface DetailsMarchandise {
  nature: ValeurListe<"nature">;
  conditionnement: ValeurListe<"conditionnement">;
  poidsKg: number;
  volumeM3: number | null;
  quantite: number | null;
  options: ValeurListe<"optionMarchandise">[];
}
export interface DetailsDemenagement {
  biens: ValeurListe<"biens">;
  etageDepart: number;
  ascenseurDepart: boolean;
  etageArrivee: number;
  ascenseurArrivee: boolean;
  volumeM3: number | null;
  contenu: ValeurListe<"contenu">[] | null;
  options: ValeurListe<"optionDemenagement">[];
}
export interface DetailsRemorquage {
  service: ValeurListe<"serviceRemorquage">;
  vehicule: ValeurListe<"vehiculeRemorque">;
  contraintes: ValeurListe<"contrainte">[];
  passagers: number | null;
}
export interface DetailsBus {
  nbPlaces: number;
  nbBus: number;
  voyage: ValeurListe<"voyage">;
  allerRetour: boolean;
  options: ValeurListe<"optionBus">[];
}
export interface DetailsAnnonce {
  marchandise: DetailsMarchandise | null;
  demenagement: DetailsDemenagement | null;
  remorquage: DetailsRemorquage | null;
  bus: DetailsBus | null;
}

export interface Lieu {
  adresse: string;
  pays: string;
  lat: number;
  lng: number;
}

export interface Annonce {
  id: number;
  activite: Activite;
  statut: StatutAnnonce;
  date: string;
  heure: string | null;
  dateRetour: string | null;
  heureRetour: string | null;
  depart: Lieu;
  arrivee: Lieu;
  distanceKm: number;
  dureeMin: number | null;
  distanceEstimee: boolean;
  /** Types de véhicule souhaités (vide = tous). */
  categories: CategorieVehicule[];
  details: DetailsAnnonce;
  commentaire: string | null;
  /** Prénom et initiale du client (vue transporteur uniquement). */
  client: string | null;
  creeLe: string;
  publieeLe: string | null;
  /** Début et livraison réels de la course (absents pour les anciennes courses). */
  demarreeLe: string | null;
  livreeLe: string | null;
  /** Motif du retrait par l'administrateur. */
  motifModeration: string | null;
  /** Client : offres en attente. */
  nbOffres: number | null;
  /** Transporteur : statut de son offre. */
  monOffre: StatutOffre | null;
  /** Coordonnées révélées après confirmation. */
  contact: Contact | null;
}

export interface FilInfo {
  compteActif: boolean;
  vehiculeUtilisable: boolean;
  activites: Activite[];
}

// ---------- Offres ----------

export type StatutOffre = "ENVOYEE" | "ACCEPTEE" | "REFUSEE" | "RETIREE" | "EXPIREE" | "ANNULEE";
export type OngletOffres = "EN_ATTENTE" | "ACCEPTEES" | "AUTRES";

export interface Contact {
  nom: string;
  telephone: string | null;
  immatriculation: string | null;
}

export interface Offre {
  id: number;
  annonceId: number;
  statut: StatutOffre;
  prix: number;
  devise: string;
  date: string;
  heure: string | null;
  message: string | null;
  transporteur: { id: number; nom: string; ville: string | null; pays: string; membreDepuis: string; coursesRealisees: number };
  vehicule: {
    id: number; categorie: CategorieVehicule; marque: string | null; annee: number | null;
    capaciteTonnes: number | null; volumeM3: number | null; nbPlaces: number | null; equipements: Equipement[];
  };
  contact: Contact | null;
  commission: number | null;
  /** Transporteur : la course confirmée est prévue après aujourd'hui (calculé par le serveur, à l'heure du lieu de départ). */
  departAnticipe: boolean;
  creeLe: string;
  modifieeLe: string;
}

/** Véhicule qui a déjà une course confirmée ce jour-là. */
export interface Occupation {
  vehiculeId: number;
  date: string;
  annonceId: number;
}

export interface MonOffre {
  offre: Offre;
  annonce: Annonce;
}

// ---------- Notifications ----------

export interface Notification {
  id: number;
  type: string;
  donnees: Record<string, string>;
  lien: string | null;
  lue: boolean;
  creeLe: string;
}

// ---------- Portefeuille ----------

export type TypeMouvement = "RECHARGE" | "COMMISSION" | "REMBOURSEMENT" | "AJUSTEMENT";

export interface Mouvement {
  id: number;
  devise: string;
  type: TypeMouvement;
  montant: number;
  soldeApres: number;
  offreId: number | null;
  reference: string | null;
  motif: string | null;
  creeLe: string;
}

export interface MonPortefeuille {
  /** `reserve` : commissions des offres en attente ; `disponible` : solde moins réserve. */
  soldes: { devise: string; solde: number; reserve: number; disponible: number }[];
  tauxCommission: number;
  mouvements: Page<Mouvement>;
}

// ---------- Support ----------

export const SUJETS = ["QUESTION", "PROBLEME_TECHNIQUE", "COMPTE", "RECHARGE_SOLDE", "SIGNALEMENT", "AUTRE"] as const;
export type SujetMessage = (typeof SUJETS)[number];
