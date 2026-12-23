import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MenuMobile } from "../components/MenuMobile";
import { pageLegale } from "../contenu/legal";
import i18n from "../i18n";
import Transporteurs from "../pages/admin/Transporteurs";
import { simulerApi } from "./faussesReponses";

const LIENS = [
  { to: "/transporteur", libelle: "Tableau de bord" },
  { to: "/transporteur/portefeuille", libelle: "Portefeuille" },
  { to: "/transporteur/dossier", libelle: "Mon dossier" },
];

describe("menu sur téléphone", () => {
  const onQuitter = vi.fn();
  const onLangue = vi.fn();
  const bouton = () => screen.getByRole("button", { name: /le menu$/ });
  const ouvert = () => bouton().getAttribute("aria-expanded") === "true";

  beforeEach(() => {
    onQuitter.mockClear();
    onLangue.mockClear();
    render(
      <MemoryRouter initialEntries={["/transporteur/portefeuille"]}>
        <MenuMobile liens={LIENS} nom="Ali Trabelsi" role="Transporteur" onLangue={onLangue} onQuitter={onQuitter} />
        <button>Ailleurs</button>
        <Routes><Route path="*" element={null} /></Routes>
      </MemoryRouter>);
  });

  it("liste toutes les pages, la langue et la déconnexion, avec le focus sur la page active", async () => {
    expect(ouvert()).toBe(false);
    await userEvent.click(bouton());
    expect(ouvert()).toBe(true);
    const panneau = document.getElementById(bouton().getAttribute("aria-controls")!)!;
    expect(panneau.hidden).toBe(false);
    expect(within(panneau).getAllByRole("link").map((a) => a.textContent)).toEqual(LIENS.map((l) => l.libelle));
    expect(document.activeElement?.textContent).toBe("Portefeuille");
    expect(document.activeElement?.getAttribute("aria-current")).toBe("page");
    await userEvent.click(within(panneau).getByText("Déconnexion"));
    expect(onQuitter).toHaveBeenCalledTimes(1);
  });

  it("se ferme avec Échap, en touchant à côté ou après un choix", async () => {
    await userEvent.click(bouton());
    await userEvent.keyboard("{Escape}");
    expect(ouvert()).toBe(false);
    expect(document.activeElement).toBe(bouton());

    await userEvent.click(bouton());
    await userEvent.click(screen.getByText("Ailleurs"));
    expect(ouvert()).toBe(false);

    await userEvent.click(bouton());
    await userEvent.click(screen.getByText("Mon dossier"));
    expect(ouvert()).toBe(false);

    await userEvent.click(bouton());
    await userEvent.click(screen.getByText("Switch to English"));
    expect(onLangue).toHaveBeenCalledTimes(1);
    expect(ouvert()).toBe(false);
  });
});

it("liste des transporteurs : chaque fiche a toutes ses informations et le bouton Examiner", async () => {
  simulerApi(() => ({ data: { page: 0, taille: 20, total: 1, totalPages: 1, contenu: [{
    id: 7, prenom: "Test", nom: "Transporteur", telephone: "+21622123456", ville: "Sfax", pays: "TN", raisonSociale: "Trans Sahel SARL",
    activites: ["BUS"], statut: "EN_ATTENTE_VALIDATION", dossierComplet: false, creeLe: "2026-12-20T10:00:00Z" }] } }));
  render(<MemoryRouter><Transporteurs /></MemoryRouter>);
  const ligne = (await screen.findByText("Test Transporteur")).closest("tr")!;
  for (const texte of ["Trans Sahel SARL", "Sfax", "+216", "Incomplet", "20/12/2026", "Examiner"]) expect(ligne.textContent).toContain(texte);
});

describe("taux de commission affiché", () => {
  async function bandeau(taux: number | null) {
    vi.resetModules(); // le taux est gardé en mémoire pendant la visite
    const { api } = await import("../api/client");
    api.defaults.adapter = async (config) => {
      if (taux === null) throw new Error("serveur coupé");
      return { data: { taux }, status: 200, statusText: "", headers: {}, config };
    };
    const { BandeauOffre } = await import("../components/auth/AuthUI");
    const { container } = render(<BandeauOffre />);
    await act(async () => {});
    return container;
  }

  it("suit le taux réel sur l'inscription", async () => {
    const zero = await bandeau(0);
    await waitFor(() => expect(zero.textContent).toContain("0 % de commission pendant le lancement"));
    const dix = await bandeau(10);
    await waitFor(() => expect(dix.textContent).toContain("Commission de 10 %"));
    expect(dix.textContent).not.toContain("lancement");
  });

  it("n'annonce aucun taux s'il n'est pas connu", async () => {
    expect((await bandeau(null)).textContent).toBe("Inscription gratuite.");
  });

  it("suit le taux réel dans les conditions, en français et en anglais", () => {
    const tarifs = (langue: string, taux: number | null) => pageLegale("conditions", langue, taux).sections.flatMap((s) => s.paragraphes).join(" ");
    expect(tarifs("fr", 0)).toContain("cette commission est de 0 %");
    expect(tarifs("fr", 2.5)).toContain("Le taux actuel est de 2,5 % du prix.");
    expect(tarifs("en", 10)).toContain("The current rate is 10% of the price.");
    for (const taux of [0, 10, null]) expect(tarifs("fr", taux)).not.toContain("{{");
    expect(i18n.t("portefeuille.commission", { taux: "10" })).toContain("10 %");
  });
});
