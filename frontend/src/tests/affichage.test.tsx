import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it } from "vitest";
import { AuthProvider } from "../auth/AuthContext";
import { DetailsService } from "../components/annonce/affichage";
import { texteNotification } from "../components/Notifications";
import { formatDate, formatNombre, formatTaille } from "../components/ui";
import i18n from "../i18n";
import DocumentsEnAttente from "../pages/admin/DocumentsEnAttente";
import AdminAnnonces from "../pages/admin/Annonces";
import VehiculeDetail from "../pages/transporteur/VehiculeDetail";
import type { Annonce, Notification } from "../types";
import { simulerApi } from "./faussesReponses";

const espaces = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");
const lieu = (adresse: string) => ({ adresse, pays: "TN", lat: 33.88, lng: 10.09 });
const vide = { marchandise: null, demenagement: null, remorquage: null, bus: null };
const annonce = (id: number, service: string) => ({
  id, activite: "REMORQUAGE", statut: "PUBLIEE", date: "2026-12-24", heure: null, depart: lieu("Gabès"), arrivee: lieu("Gabès"),
  distanceKm: 0, categories: [], commentaire: null, client: "Test C.", creeLe: "2026-12-23T10:00:00Z", motifModeration: null,
  details: { ...vide, remorquage: { service, vehicule: "VOITURE", contraintes: [], passagers: 0 } },
}) as unknown as Annonce;

it("écrit les nombres et les dates selon la langue", async () => {
  const fret = { ...annonce(1, "REMORQUAGE"), details: { ...vide, marchandise: {
    nature: "COLIS_PALETTES", conditionnement: "PALETTES", poidsKg: 800, volumeM3: 12.5, quantite: 1200, options: [] } } } as unknown as Annonce;
  const { rerender } = render(<DetailsService annonce={fret} />);
  expect(screen.getByText("12,5 m³")).toBeTruthy();
  expect(formatDate("2026-04-03T10:00:00Z")).toBe("03/04/2026");
  expect(espaces(formatNombre(1200.5))).toBe("1 200,5");
  await i18n.changeLanguage("en");
  rerender(<DetailsService annonce={fret} />);
  expect(screen.getByText("12.5 m³")).toBeTruthy();
  expect(formatDate("2026-04-03T10:00:00Z")).toBe("3 Apr 2026");
  expect(formatTaille(1.5 * 1024 * 1024)).toBe("1.5 MB");
});

it("un dépannage sur place n'affiche qu'un lieu, sans flèche", async () => {
  simulerApi(() => ({ data: { contenu: [annonce(1, "DEPANNAGE_SUR_PLACE"), annonce(2, "REMORQUAGE")], page: 0, taille: 20, total: 2, totalPages: 1 } }));
  render(<MemoryRouter><AdminAnnonces /></MemoryRouter>);
  expect(await screen.findByText("Gabès")).toBeTruthy();
  expect(screen.getAllByText(/→/)).toHaveLength(1);
});

it("la notification d'un dépannage sur place, ancienne ou nouvelle, n'a pas de flèche", () => {
  const texte = (donnees: Record<string, string>, type = "NOUVELLE_ANNONCE") =>
    espaces(texteNotification({ type, donnees } as Notification, i18n.t, "fr"));
  expect(texte({ depart: "Gabès", arrivee: "Gabès" })).not.toContain("→");
  expect(texte({ depart: "Gabès" })).toMatch(/: Gabès$/);
  expect(texte({ depart: "Sfax", arrivee: "Sousse" })).toContain("Sfax → Sousse");
  expect(texte({ montant: "-10", devise: "TND", solde: "80" }, "SOLDE_MODIFIE")).toContain("10 DT ont été retirés");
});

it("documents : nom complet ou raison sociale, avec un lien vers la fiche", async () => {
  const document = (id: number) => ({ id, type: "ASSURANCE", dateExpiration: null, creeLe: "2026-12-23T10:00:00Z" });
  simulerApi(() => ({ data: [
    { document: document(1), vehiculeId: 1, immatriculation: "1 TU 1", transporteurId: 7, transporteur: "Test Transporteur", entreprise: null },
    { document: document(2), vehiculeId: 2, immatriculation: "2 TU 2", transporteurId: 8, transporteur: "Ali Ben Salah", entreprise: "Trans Sahel SARL" }] }));
  render(<MemoryRouter><DocumentsEnAttente /></MemoryRouter>);
  expect((await screen.findByRole("link", { name: "Test Transporteur" })).getAttribute("href")).toBe("/admin/transporteurs/7");
  expect(screen.getByRole("link", { name: "Trans Sahel SARL" }).getAttribute("href")).toBe("/admin/transporteurs/8");
});

it("fiche véhicule : « Véhicule enregistré » disparaît quand on enregistre une modification", async () => {
  const categorie = { id: 4, code: "PORTEUR", activite: "MARCHANDISE", libelleFr: "Porteur", libelleEn: "Truck", capaciteFr: null, capaciteEn: null, icone: "porteur" };
  const vehicule = { id: 1, categorie, activite: "MARCHANDISE", pays: "TN", immatriculation: "214 TU 8812", marque: null, modele: null, annee: 2019,
    capaciteTonnes: 12, volumeM3: null, nbPlaces: null, equipements: [], disponible: true, etatConformite: "A_COMPLETER", utilisable: false, documents: [], creeLe: "2026-12-01T00:00:00Z" };
  simulerApi(({ url }) => {
    if (url === "/auth/refresh") return { data: { token: "x", message: null, utilisateur: { id: 7, role: "TRANSPORTEUR", prenom: "A", nom: "B", pays: "TN", statut: "ACTIF" } } };
    if (url.endsWith("/pays")) return { data: [{ code: "TN", nomFr: "Tunisie", nomEn: "Tunisia", indicatif: "+216", devise: "TND", ue: false }] };
    if (url.endsWith("/regions")) return { data: [] };
    if (url.endsWith("/categories-vehicule")) return { data: [categorie] };
    if (url.endsWith("/dossier")) return { data: { profil: { activites: ["MARCHANDISE"] } } };
    return { data: vehicule };
  });
  render(
    <MemoryRouter initialEntries={[{ pathname: "/v/1", state: { nouveau: true } }]}>
      <AuthProvider><Routes><Route path="/v/:id" element={<VehiculeDetail />} /></Routes></AuthProvider>
    </MemoryRouter>);
  const enregistre = i18n.t("flotte.detail.enregistre");
  expect(await screen.findByText(enregistre)).toBeTruthy();
  await userEvent.click(screen.getByText(i18n.t("flotte.detail.enregistrer")));
  expect(await screen.findByText(i18n.t("flotte.detail.modifie"))).toBeTruthy();
  expect(screen.queryByText(enregistre)).toBeNull();
});
