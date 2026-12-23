import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import i18n from "../i18n";
import DemandeDetail from "../pages/transporteur/DemandeDetail";
import Portefeuille from "../pages/transporteur/Portefeuille";
import { commissionSur } from "../utils/prix";
import { simulerApi } from "./faussesReponses";

const categorie = { id: 9, code: "BUS", activite: "BUS", libelleFr: "Autocar", libelleEn: "Coach", capaciteFr: null, capaciteEn: null, icone: "bus" };
const lieu = { adresse: "Sfax", pays: "TN", lat: 34.7, lng: 10.7 };
const annonce = {
  id: 42, activite: "BUS", statut: "OFFRES_RECUES", date: "2099-12-26", heure: null, dateRetour: null, heureRetour: null,
  depart: lieu, arrivee: { ...lieu, adresse: "Tunis" }, distanceKm: 270, dureeMin: 180, distanceEstimee: false, categories: [],
  details: { marchandise: null, demenagement: null, remorquage: null, bus: { nbPlaces: 45, nbBus: 1, voyage: "EXCURSION", allerRetour: false, options: [] } },
  commentaire: null, client: "Sami C.", creeLe: "2026-12-20T10:00:00Z", publieeLe: null, motifModeration: null, nbOffres: null,
  demarreeLe: null, livreeLe: null, monOffre: null, contact: null,
};
const vehicule = { id: 5, categorie, activite: "BUS", utilisable: true, etatConformite: "CONFORME", immatriculation: "214 TU 8812", documents: [], equipements: [] };
/** Texte de la page avec des espaces ordinaires (les montants utilisent des espaces insécables). */
const texte = () => document.body.textContent!.replace(/\s/g, " ");

beforeEach(() => {
  simulerApi(({ methode, url }) => {
    if (url.endsWith("/referentiel/commission")) return { data: { taux: 10 } };
    if (url.endsWith("/referentiel/pays")) return { data: [{ code: "TN", nomFr: "Tunisie", nomEn: "Tunisia", indicatif: "+216", devise: "TND", ue: false }] };
    if (url.includes("/referentiel/")) return { data: [] };
    if (methode === "put") return { status: 402, data: { code: "SOLDE_INSUFFISANT", message: "x", details: { devise: "TND", disponible: 20, necessaire: 50 } } };
    if (url === "/transporteur/annonces/42") return { data: annonce };
    if (url === "/transporteur/offres/occupations") return { data: [] };
    if (url === "/transporteur/vehicules") return { data: [vehicule] };
    if (url === "/transporteur/portefeuille") return { data: {
      soldes: [{ devise: "TND", solde: 100, reserve: 80, disponible: 20 }], tauxCommission: 10,
      mouvements: { contenu: [], page: 0, taille: 20, total: 0, totalPages: 0 } } };
    return { status: 404 };
  });
});
afterEach(async () => { await i18n.changeLanguage("fr"); });

async function saisirPrix(prix: string) {
  const user = userEvent.setup();
  render(<MemoryRouter initialEntries={["/d/42"]}><Routes><Route path="/d/:id" element={<DemandeDetail />} /></Routes></MemoryRouter>);
  await user.type(await screen.findByPlaceholderText("350"), prix);
  return user;
}

describe("commission réservée", () => {
  it("le formulaire affiche la commission estimée", async () => {
    await saisirPrix("500");
    await screen.findByText(/Commission/);
    expect(texte()).toContain("Commission : 50 DT (10 %)");
  });

  it("le refus indique le montant disponible et le montant nécessaire", async () => {
    const user = await saisirPrix("500");
    await user.click(screen.getByText("Envoyer l'offre"));
    await screen.findByText(/Montant disponible insuffisant/);
    expect(texte()).toContain("20 DT disponibles, 50 DT nécessaires");
  });

  it("les mêmes textes existent en anglais", async () => {
    await i18n.changeLanguage("en");
    const user = await saisirPrix("500");
    await screen.findByText(/Commission:/);
    expect(texte()).toContain("Commission: 50 DT (10%)");
    await user.click(screen.getByText(i18n.t("offres.transporteur.envoyer")));
    await screen.findByText(/Not enough available/);
    expect(texte()).toContain("you have 20 DT and need 50 DT");
  });

  it("le portefeuille affiche solde, réservé et disponible", async () => {
    render(<MemoryRouter><Portefeuille /></MemoryRouter>);
    await screen.findByText("Réservé par vos offres en attente");
    expect(texte()).toMatch(/Solde.*100 DT.*Réservé par vos offres en attente80 DT.*Disponible20 DT/);
  });

  it("arrondit au centime comme le serveur", () => {
    expect([commissionSur(12.35, 10), commissionSur(100.45, 10), commissionSur(333.33, 7.5)]).toEqual([1.24, 10.05, 25]);
  });
});
