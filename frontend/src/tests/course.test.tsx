import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { AuthProvider } from "../auth/AuthContext";
import { Cloche, texteNotification } from "../components/Notifications";
import i18n from "../i18n";
import ClientDashboard from "../pages/ClientDashboard";
import PageNotifications from "../pages/Notifications";
import TransporteurDashboard from "../pages/TransporteurDashboard";
import DemandeDetail from "../pages/transporteur/DemandeDetail";
import type { Notification, StatutAnnonce, StatutOffre } from "../types";
import { simulerApi, type Appel } from "./faussesReponses";

const page = (contenu: unknown[], total = contenu.length) => ({ contenu, page: 0, taille: 20, total, totalPages: 1 });
const categorie = { id: 9, code: "BUS", activite: "BUS", libelleFr: "Autocar", libelleEn: "Coach", capaciteFr: null, capaciteEn: null, icone: "bus" };
const lieu = { adresse: "Sfax", pays: "TN", lat: 34.7, lng: 10.7 };
const COORDONNEES = /coordonnées du client vous seront communiquées/;

let etat: { occupe?: string;  annonce: StatutAnnonce; offre: StatutOffre | null; anticipe: boolean; pays: string };
let appels: Appel[];
/** Adresse et paramètres de chaque modification envoyée. */
const envois = () => appels.filter((a) => a.methode === "patch" || a.methode === "put");

const annonce = () => ({
  id: 41, activite: "BUS", statut: etat.annonce, date: "2099-12-26", heure: null, dateRetour: null, heureRetour: null,
  depart: { ...lieu, pays: etat.pays }, arrivee: { ...lieu, adresse: "Tunis" }, distanceKm: 270, dureeMin: 180, distanceEstimee: false, categories: [],
  details: { marchandise: null, demenagement: null, remorquage: null, bus: { nbPlaces: 45, nbBus: 1, voyage: "EXCURSION", allerRetour: false, options: [] } },
  commentaire: null, client: "Sami C.", creeLe: "2026-12-20T10:00:00Z", publieeLe: null, motifModeration: null, nbOffres: null,
  demarreeLe: null, livreeLe: null, monOffre: etat.offre,
  contact: etat.offre === "ACCEPTEE" ? { nom: "Sami Client", telephone: "+21622123456", immatriculation: null } : null,
});
const vehicule = { id: 5, categorie, activite: "BUS", utilisable: true, etatConformite: "CONFORME", immatriculation: "214 TU 8812", documents: [], equipements: [] };
const offre = () => ({
  id: 70, annonceId: 41, statut: etat.offre, prix: 400, devise: "TND", date: "2026-12-26", heure: null, message: null,
  transporteur: { id: 7, nom: "Ali T.", ville: null, pays: "TN", membreDepuis: "2026-01-01T00:00:00Z", coursesRealisees: 0 },
  vehicule, contact: null, commission: 0, departAnticipe: etat.anticipe && etat.annonce === "CONFIRMEE", creeLe: "", modifieeLe: "",
});

beforeEach(() => {
  etat = { annonce: "CONFIRMEE", offre: "ACCEPTEE", anticipe: true, pays: "TN" };
  appels = simulerApi(({ methode, url }) => {
    if (url.endsWith("/referentiel/pays")) return { data: [
      { code: "TN", nomFr: "Tunisie", nomEn: "Tunisia", indicatif: "+216", devise: "TND", ue: false },
      { code: "FR", nomFr: "France", nomEn: "France", indicatif: "+33", devise: "EUR", ue: true }] };
    if (url.includes("/referentiel/")) return { data: [] };
    if (url.endsWith("/demarrer")) { etat.annonce = "EN_COURS"; return {}; }
    if (url.endsWith("/livrer")) { etat.annonce = "LIVREE"; return {}; }
    if (url.endsWith("/retirer")) { etat.offre = "RETIREE"; return {}; }
    if (methode === "put") { etat.offre = "ENVOYEE"; return { data: offre() }; }
    if (url === "/transporteur/annonces/41") return { data: annonce() };
    if (url === "/transporteur/annonces/41/offre") return { data: offre() };
    if (url === "/transporteur/offres/occupations") return { data: etat.occupe ? [{ vehiculeId: 5, date: etat.occupe, annonceId: 99 }] : [] };
    if (url === "/transporteur/vehicules") return { data: [vehicule] };
    return { status: 404 };
  });
});

async function ouvrirDemande() {
  render(<MemoryRouter initialEntries={["/d/41"]}><Routes><Route path="/d/:id" element={<DemandeDetail />} /></Routes></MemoryRouter>);
  await screen.findByText("Sami C.", { exact: false });
}

describe("course du transporteur", () => {
  it("un départ anticipé demande une seule confirmation, avec la date prévue", async () => {
    const user = userEvent.setup();
    await ouvrirDemande();
    await user.click(await screen.findByText("Commencer la course"));
    expect(screen.getByText(/prévue le 26\/12\. La commencer aujourd'hui \?/)).toBeTruthy();
    expect(envois()).toHaveLength(0);
    await user.click(screen.getByText("Garder"));
    expect(screen.queryByText(/prévue le/)).toBeNull();
    await user.click(screen.getByText("Commencer la course"));
    await user.dblClick(screen.getByText("Oui, commencer"));
    await screen.findByText("Course en cours");
    expect(envois()).toHaveLength(1);
    expect(envois()[0].params).toEqual({ departAnticipeConfirme: true });
  });

  it("le jour prévu, la confirmation ne parle pas de date", async () => {
    etat.anticipe = false;
    const user = userEvent.setup();
    await ouvrirDemande();
    await user.click(await screen.findByText("Commencer la course"));
    expect(screen.queryByText(/prévue le/)).toBeNull();
    await user.click(screen.getByText("Oui, commencer"));
    await screen.findByText("Course en cours");
    expect(envois()[0].params).toEqual({ departAnticipeConfirme: false });
  });

  it("la livraison se confirme, puis le titre et l'état suivent la course", async () => {
    etat.annonce = "EN_COURS";
    const user = userEvent.setup();
    await ouvrirDemande();
    await user.click(await screen.findByText("Signaler la livraison"));
    expect(envois()).toHaveLength(0);
    await user.click(screen.getByText("Oui, livrée"));
    expect(await screen.findByText("Course livrée")).toBeTruthy();
    expect(screen.queryByText("Offre acceptée")).toBeNull();
    expect(screen.queryByText("Course confirmée")).toBeNull();
    expect(document.querySelector('[aria-current="step"]')?.textContent).toBe("Livrée");
    expect(screen.queryByText(COORDONNEES)).toBeNull();
  });
});

describe("offre du transporteur", () => {
  it("se retire après confirmation, puis un nouvel envoi dit « Offre envoyée »", async () => {
    Object.assign(etat, { annonce: "OFFRES_RECUES", offre: "ENVOYEE" });
    const user = userEvent.setup();
    await ouvrirDemande();
    expect(screen.getByText(COORDONNEES)).toBeTruthy();
    await user.click(await screen.findByText("Retirer"));
    expect(envois()).toHaveLength(0);
    await user.click(screen.getByText("Oui, retirer"));
    await user.type(await screen.findByPlaceholderText("350"), "420");
    await user.click(screen.getByText("Envoyer l'offre"));
    expect(await screen.findByText("Offre envoyée. Le client est prévenu.")).toBeTruthy();
    expect(screen.queryByText("Offre modifiée.")).toBeNull();
  });

  it("un véhicule déjà pris ce jour-là est signalé, sans bloquer l'envoi", async () => {
    Object.assign(etat, { annonce: "PUBLIEE", offre: null, occupe: "2099-12-26" });
    const user = userEvent.setup();
    await ouvrirDemande();
    expect(await screen.findByText(/a déjà une course confirmée le 26\/12/)).toBeTruthy();
    fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: "2099-12-27" } });
    expect(screen.queryByText(/a déjà une course confirmée/)).toBeNull();
    fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: "2099-12-26" } });
    await user.type(screen.getByPlaceholderText("350"), "420");
    await user.click(screen.getByText("Envoyer l'offre"));
    expect(await screen.findByText("Offre envoyée. Le client est prévenu.")).toBeTruthy();
  });

  it("le prix affiche la devise du pays de départ", async () => {
    Object.assign(etat, { annonce: "PUBLIEE", offre: null, pays: "FR" });
    await ouvrirDemande();
    expect(await screen.findByText("€")).toBeTruthy();
  });
});

describe("notifications", () => {
  let lues: Set<number>;
  const deux = () => [1, 2].map((id) => ({ id, type: "COMPTE_VALIDE", donnees: {}, lien: null, lue: lues.has(id), creeLe: "2026-12-23T10:00:00Z" }));
  const pastille = () => screen.getByRole("button", { name: /^Notifications/ }).textContent;

  beforeEach(async () => {
    lues = new Set();
    simulerApi(({ methode, url }) => {
      if (methode === "patch") { (url.endsWith("tout-lu") ? [1, 2] : [Number(url.split("/")[2])]).forEach((id) => lues.add(id)); return {}; }
      return { data: url.endsWith("non-lues") ? { nonLues: 2 - lues.size } : { notifications: deux(), nonLues: 2 - lues.size } };
    });
    render(<MemoryRouter><Cloche /><main><PageNotifications /></main></MemoryRouter>);
    await waitFor(() => expect(pastille()).toBe("2"));
    await screen.findAllByText(/Votre compte est validé/);
  });

  it("« Tout marquer comme lu » vide la pastille tout de suite", async () => {
    await userEvent.click(screen.getByText("Tout marquer comme lu"));
    await waitFor(() => expect(pastille()).toBe(""));
    expect(screen.queryByText("Tout marquer comme lu")).toBeNull();
  });

  it("lire une seule notification enlève 1 à la pastille", async () => {
    await userEvent.click(screen.getAllByText(/Votre compte est validé/)[0]);
    await waitFor(() => expect(pastille()).toBe("1"));
  });

  it("le menu de la cloche met aussi la page à jour", async () => {
    await userEvent.click(screen.getByRole("button", { name: /^Notifications/ }));
    await userEvent.click(screen.getAllByText("Tout marquer comme lu")[0]);
    await waitFor(() => expect(screen.queryByText("Tout marquer comme lu")).toBeNull());
    expect(pastille()).toBe("");
  });
});

it("les notifications de documents ont une formulation neutre", async () => {
  const texte = (type: string) => texteNotification({ type, donnees: { document: "ASSURANCE", immatriculation: "214 TU 8812", motif: "flou" } } as unknown as Notification, i18n.t, i18n.language);
  expect(texte("DOCUMENT_VEHICULE_VALIDE")).toBe("Document validé : attestation d'assurance (véhicule 214 TU 8812).");
  expect(texte("DOCUMENT_VEHICULE_REFUSE")).toContain("Document refusé : attestation d'assurance");
  await i18n.changeLanguage("en");
  expect(texte("DOCUMENT_VEHICULE_VALIDE")).toMatch(/^Document approved: insurance certificate/);
});

describe("tableaux de bord", () => {
  const ouvrir = async (Page: () => React.JSX.Element) => {
    render(<MemoryRouter><AuthProvider><Page /></AuthProvider></MemoryRouter>);
    await act(async () => {});
  };

  it("transporteur : nombre réel d'offres en attente, avec un lien", async () => {
    simulerApi(({ url }) => (url === "/transporteur/offres" ? { data: page([], 4) } : url === "/transporteur/annonces" ? { data: page([], 9) } : { data: [] }));
    await ouvrir(TransporteurDashboard);
    const lien = (await screen.findByText("Offres envoyées")).closest("a")!;
    await waitFor(() => expect(lien.textContent).toContain("4"));
    expect(lien.getAttribute("href")).toBe("/transporteur/offres");
    expect(screen.queryByText(/Bientôt/)).toBeNull();
  });

  it("client : une livraison à confirmer est signalée avec un lien vers l'annonce", async () => {
    etat = { annonce: "LIVREE", offre: null, anticipe: false, pays: "TN" };
    simulerApi(({ url, params }) => ({ data: url === "/client/annonces" ? page(params?.onglet === "A_CLOTURER" ? [annonce()] : []) : [] }));
    await ouvrir(ClientDashboard);
    const titre = await screen.findByText("Livraison à confirmer");
    expect(titre.parentElement!.querySelector("a")!.getAttribute("href")).toBe("/client/annonces/41");
  });
});
