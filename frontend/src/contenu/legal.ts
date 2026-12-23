import { EDITEUR } from "../config/editeur";

/**
 * Textes de la politique de confidentialité et des conditions d'utilisation.
 * Modèles rédigés pour Transigo : à faire relire par un juriste avant la mise en ligne
 * (droit tunisien, loi organique n° 2004-63, et RGPD pour les utilisateurs européens).
 * Les autres langues reprennent le texte français tant qu'aucune traduction n'est fournie.
 */
export interface Section {
  titre: string;
  paragraphes: string[];
}
export interface PageLegale {
  titre: string;
  intro: string;
  sections: Section[];
}

const e = EDITEUR;

const confidentialiteFr: PageLegale = {
  titre: "Politique de confidentialité",
  intro: `Cette page explique quelles données Transigo utilise, pourquoi, avec qui elles sont partagées et comment exercer vos droits. Dernière mise à jour : ${e.miseAJour}.`,
  sections: [
    { titre: "Responsable du traitement", paragraphes: [
      `${e.nom}, ${e.adresse}. Contact pour toute question sur vos données : ${e.email}.`,
    ] },
    { titre: "Données que nous utilisons", paragraphes: [
      "Compte : prénom, nom, numéro de téléphone (vérifié par SMS), pays, langue et mot de passe, conservé uniquement sous forme chiffrée.",
      "Transporteurs : informations professionnelles (adresse, ville, société, identifiant fiscal le cas échéant), documents d'identité, permis et licence de transport, véhicules et leurs documents (certificat d'immatriculation, assurance, contrôle technique).",
      "Annonces et offres : adresses de départ et d'arrivée avec leurs coordonnées GPS, dates, description du besoin, prix et messages des offres.",
      "Position de votre appareil : utilisée seulement quand vous appuyez sur « Ma position », avec l'autorisation de votre navigateur. Elle n'est enregistrée que si vous la choisissez comme adresse d'une annonce.",
      "Données techniques : journal des connexions et un cookie de session nécessaire pour rester connecté.",
    ] },
    { titre: "Pourquoi", paragraphes: [
      "Faire fonctionner le service : publier vos demandes, les montrer aux seuls transporteurs dont les véhicules et les zones correspondent, transmettre les offres et, après votre choix, échanger les coordonnées.",
      "Vérifier les transporteurs avant de les laisser répondre aux demandes.",
      "Sécuriser la plateforme (prévention de la fraude et des abus), répondre à vos messages et respecter nos obligations légales.",
      "Nous ne vendons pas vos données et n'affichons pas de publicité ciblée.",
    ] },
    { titre: "Qui voit quoi", paragraphes: [
      "Avant la confirmation, un transporteur ne voit que votre prénom et l'initiale de votre nom, et le détail de la demande. Votre numéro de téléphone ne lui est communiqué que si vous choisissez son offre ; vous recevez alors le sien.",
      "De même, avant la confirmation, vous ne voyez du transporteur que son prénom et l'initiale de son nom, sa ville, son véhicule et son nombre de courses. Son nom complet (ou la raison sociale d'une société), son numéro et l'immatriculation du véhicule ne vous sont communiqués qu'une fois son offre confirmée.",
      "Prestataires techniques : hébergement, envoi des SMS, cartographie (recherche d'adresse et calcul d'itinéraire via des services OpenStreetMap, fonds de carte Esri et données de trafic TomTom). Ils ne reçoivent que ce qui est nécessaire à leur fonction.",
      "Autorités : uniquement sur demande légale.",
    ] },
    { titre: "Durée de conservation", paragraphes: [
      "Vos données sont conservées tant que votre compte est ouvert.",
      "Si vous supprimez votre compte, votre identité (nom, téléphone, e-mail) est effacée immédiatement et les documents des transporteurs sont supprimés. L'historique des courses et des mouvements de solde est conservé sous forme anonyme pour nos obligations comptables.",
    ] },
    { titre: "Vos droits", paragraphes: [
      "Vous pouvez accéder à vos données, les faire corriger, vous opposer à un traitement ou supprimer votre compte depuis la page « Suppression du compte ».",
      "En Tunisie, ces droits sont prévus par la loi organique n° 2004-63 du 27 juillet 2004 ; vous pouvez saisir l'Instance nationale de protection des données personnelles (INPDP). Dans l'Union européenne, le RGPD s'applique et vous pouvez saisir l'autorité de protection des données de votre pays.",
      `Pour exercer vos droits : ${e.email}.`,
    ] },
    { titre: "Cookies et stockage local", paragraphes: [
      "Transigo utilise un seul cookie, technique, pour garder votre session ouverte. Votre navigateur garde aussi vos préférences (langue, type de carte). Il n'y a pas de traceur publicitaire.",
    ] },
  ],
};

const conditionsFr: PageLegale = {
  titre: "Conditions d'utilisation",
  intro: `Ces conditions s'appliquent à toute personne qui utilise Transigo. Dernière mise à jour : ${e.miseAJour}.`,
  sections: [
    { titre: "Ce que fait Transigo", paragraphes: [
      "Transigo met en relation des clients qui ont un besoin de transport (marchandises, déménagement, remorquage, location de bus) et des transporteurs vérifiés. Transigo n'est pas transporteur et n'est pas partie au contrat de transport conclu entre le client et le transporteur.",
    ] },
    { titre: "Comptes", paragraphes: [
      "Les informations de votre compte doivent être exactes et votre numéro de téléphone doit vous appartenir. Gardez votre mot de passe pour vous.",
      "Un transporteur ne peut répondre aux demandes qu'après la vérification de ses documents et d'au moins un véhicule. Transigo peut suspendre un compte en cas de documents faux ou expirés, d'abus ou de non-respect de ces conditions.",
    ] },
    { titre: "Annonces", paragraphes: [
      "Le client décrit son besoin de façon sincère : nature et poids des marchandises, accès, nombre de passagers. Il est interdit de demander le transport de produits illicites ou de matières dangereuses sans le déclarer.",
      "Transigo peut retirer une annonce qui ne respecte pas ces règles ; le client est prévenu du motif.",
    ] },
    { titre: "Offres et confirmation", paragraphes: [
      "Le transporteur s'engage sur le prix, la date et le véhicule de son offre tant qu'il ne l'a pas retirée.",
      "Quand le client choisit une offre, les autres sont refusées et les deux parties reçoivent leurs coordonnées. Le prix et son paiement sont convenus directement entre elles : Transigo n'encaisse pas le prix du transport.",
    ] },
    { titre: "Tarifs", paragraphes: [
      "Transigo est gratuit pour les clients.",
      "Pour les transporteurs, une commission peut être prélevée sur un solde prépayé quand une offre est confirmée.{{taux}} Tout changement de taux est annoncé à l'avance et ne s'applique qu'aux offres envoyées après son entrée en vigueur. Les conditions de recharge et de remboursement du solde sont communiquées au moment de la recharge.",
    ] },
    { titre: "Annulation", paragraphes: [
      "Le client peut annuler sa demande tant que le transport n'a pas commencé ; une commission déjà prélevée est alors rendue au transporteur. Le transporteur peut retirer son offre tant qu'elle n'a pas été choisie.",
      "Après une confirmation, la partie qui ne peut plus honorer son engagement prévient l'autre au plus vite et peut écrire au support.",
    ] },
    { titre: "Responsabilités", paragraphes: [
      "Le transporteur est responsable de l'exécution du transport, de ses autorisations et de ses assurances. Le client est responsable de l'exactitude de sa demande et de la conformité de ce qui est transporté.",
      "Transigo assure le bon fonctionnement de la plateforme avec les moyens raisonnables d'un service en ligne et vérifie les documents des transporteurs ; Transigo ne garantit pas l'exécution des transports et ne fournit pas d'assurance des marchandises.",
    ] },
    { titre: "Droit applicable", paragraphes: [
      "Ces conditions sont régies par le droit tunisien. Un consommateur résidant dans l'Union européenne conserve les protections impératives du droit de son pays de résidence. En cas de litige, une solution amiable est recherchée d'abord, via le support.",
    ] },
  ],
};

const confidentialiteEn: PageLegale = {
  titre: "Privacy policy",
  intro: `This page explains which data Transigo uses, why, who it is shared with and how to exercise your rights. Last updated: ${e.miseAJour}.`,
  sections: [
    { titre: "Data controller", paragraphes: [`${e.nom}, ${e.adresse}. Questions about your data: ${e.email}.`] },
    { titre: "Data we use", paragraphes: [
      "Account: first name, last name, phone number (verified by text message), country, language and password, stored only in hashed form.",
      "Carriers: business details (address, city, company, tax ID where relevant), identity document, driving licence and transport licence, vehicles and their documents (registration, insurance, roadworthiness test).",
      "Requests and quotes: pickup and destination addresses with their GPS coordinates, dates, description of the job, prices and quote messages.",
      "Your device's location: used only when you tap “My location”, with your browser's permission. It is stored only if you choose it as an address for a request.",
      "Technical data: sign-in logs and one session cookie needed to keep you signed in.",
    ] },
    { titre: "Why", paragraphes: [
      "To run the service: publish your requests, show them only to carriers whose vehicles and areas match, pass on quotes and, once you choose one, exchange contact details.",
      "To verify carriers before they can answer requests.",
      "To keep the platform secure (fraud and abuse prevention), answer your messages and meet our legal obligations.",
      "We don't sell your data and don't show targeted advertising.",
    ] },
    { titre: "Who sees what", paragraphes: [
      "Before confirmation, a carrier only sees your first name, the initial of your last name and the details of the request. Your phone number is shared only if you choose their quote; you then receive theirs.",
      "Likewise, before confirmation you only see the carrier's first name and the initial of their last name, their city, vehicle and number of jobs. Their full name (or company name), phone number and vehicle registration are shared with you only once you confirm their quote.",
      "Technical providers: hosting, text messages, mapping (address search and routing via OpenStreetMap services, Esri base maps and TomTom traffic data). They receive only what their function requires.",
      "Authorities: only when legally required.",
    ] },
    { titre: "How long we keep data", paragraphes: [
      "Your data is kept while your account is open.",
      "If you delete your account, your identity (name, phone, email) is erased immediately and carrier documents are deleted. The history of jobs and balance movements is kept in anonymous form for accounting obligations.",
    ] },
    { titre: "Your rights", paragraphes: [
      "You can access your data, have it corrected, object to its use or delete your account from the “Delete account” page.",
      "In Tunisia these rights come from Organic Law No. 2004-63 of 27 July 2004, and you can contact the national data protection authority (INPDP). In the European Union the GDPR applies and you can contact your country's data protection authority.",
      `To exercise your rights: ${e.email}.`,
    ] },
    { titre: "Cookies and local storage", paragraphes: [
      "Transigo uses a single technical cookie to keep your session open. Your browser also stores your preferences (language, map type). There are no advertising trackers.",
    ] },
  ],
};

const conditionsEn: PageLegale = {
  titre: "Terms of use",
  intro: `These terms apply to anyone who uses Transigo. Last updated: ${e.miseAJour}.`,
  sections: [
    { titre: "What Transigo does", paragraphes: [
      "Transigo connects customers who need transport (goods, house moves, towing, bus hire) with verified carriers. Transigo is not a carrier and is not a party to the transport contract between the customer and the carrier.",
    ] },
    { titre: "Accounts", paragraphes: [
      "Your account details must be accurate and your phone number must be yours. Keep your password to yourself.",
      "A carrier can answer requests only after their documents and at least one vehicle have been verified. Transigo may suspend an account for false or expired documents, abuse or breach of these terms.",
    ] },
    { titre: "Requests", paragraphes: [
      "Customers describe their needs honestly: type and weight of goods, access, number of passengers. Requests to move illegal goods, or dangerous goods without declaring them, are not allowed.",
      "Transigo may remove a request that breaks these rules; the customer is told why.",
    ] },
    { titre: "Quotes and confirmation", paragraphes: [
      "A carrier is bound by the price, date and vehicle of their quote until they withdraw it.",
      "When the customer chooses a quote, the others are declined and both parties receive each other's contact details. The price and its payment are agreed directly between them: Transigo does not collect the transport price.",
    ] },
    { titre: "Fees", paragraphes: [
      "Transigo is free for customers.",
      "For carriers, a commission may be taken from a prepaid balance when a quote is confirmed.{{taux}} Any change is announced in advance and applies only to quotes sent after it takes effect. Top-up and refund conditions for the balance are given when you top up.",
    ] },
    { titre: "Cancellation", paragraphes: [
      "Customers can cancel a request until the job has started; any commission already taken is returned to the carrier. Carriers can withdraw a quote until it has been chosen.",
      "After confirmation, a party that can no longer keep its commitment tells the other as soon as possible and can write to support.",
    ] },
    { titre: "Responsibilities", paragraphes: [
      "The carrier is responsible for carrying out the job, and for its permits and insurance. The customer is responsible for an accurate request and for what is transported.",
      "Transigo runs the platform with the reasonable care of an online service and checks carriers' documents; Transigo does not guarantee that jobs are carried out and does not provide goods insurance.",
    ] },
    { titre: "Governing law", paragraphes: [
      "These terms are governed by Tunisian law. Consumers living in the European Union keep the mandatory protections of the law of their country of residence. In a dispute, an amicable solution is sought first, through support.",
    ] },
  ],
};

/** Phrase sur le taux en vigueur ; rien si le taux n'est pas connu. */
function phraseTaux(taux: number | null, en: boolean): string {
  if (taux === null) return "";
  if (taux === 0) return en ? " During launch, this commission is 0%." : " Pendant le lancement, cette commission est de 0 %.";
  return en ? ` The current rate is ${taux.toLocaleString("en")}% of the price.` : ` Le taux actuel est de ${taux.toLocaleString("fr")} % du prix.`;
}

export function pageLegale(page: "confidentialite" | "conditions", langue: string, taux: number | null): PageLegale {
  const en = langue.startsWith("en");
  if (page === "confidentialite") return en ? confidentialiteEn : confidentialiteFr;
  const contenu = en ? conditionsEn : conditionsFr;
  return {
    ...contenu,
    sections: contenu.sections.map((s) => ({ ...s, paragraphes: s.paragraphes.map((p) => p.replace("{{taux}}", phraseTaux(taux, en))) })),
  };
}
