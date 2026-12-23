import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import AdminSoldes from "../pages/admin/Soldes";
import { simulerApi, type Appel } from "./faussesReponses";

const A_CONFIRMER = { transporteur: "Test Transporteur", devise: "TND", soldeActuel: 90, montant: -500, nouveauSolde: -410 };
let appels: Appel[];
const mouvements = () => appels.filter((a) => a.methode === "post");

beforeEach(() => {
  appels = simulerApi(({ methode, url, corps }) => {
    if (methode === "get") return { data: { contenu: [], page: 0, taille: 30, total: 0, totalPages: 0 } };
    if (url.includes("/999/")) return { status: 404, data: { code: "TRANSPORTEUR_INTROUVABLE", message: "Transporteur introuvable" } };
    if (corps.montant === -500 && corps.soldeNegatifConfirme !== -410)
      return { status: 409, data: { code: "CONFIRMATION_SOLDE_NEGATIF", message: "x", details: A_CONFIRMER } };
    return { data: { devise: "TND", solde: 1 } };
  });
});

async function saisir(user: ReturnType<typeof userEvent.setup>, v: { id?: string; type?: string; montant: string; motif?: string }) {
  const champ = (nom: RegExp) => screen.getByLabelText(nom);
  await user.clear(champ(/N° transporteur/));
  await user.type(champ(/N° transporteur/), v.id ?? "7");
  if (v.type) await user.selectOptions(champ(/^Type/), v.type);
  await user.clear(champ(/^Montant/));
  await user.type(champ(/^Montant/), v.montant);
  await user.clear(champ(/^Motif/));
  if (v.motif) await user.type(champ(/^Motif/), v.motif);
  await user.click(screen.getByText("Enregistrer le mouvement"));
}

describe("Soldes : motif", () => {
  it("est exigé pour un ajustement, espaces refusés", async () => {
    const user = userEvent.setup();
    render(<AdminSoldes />);
    expect(screen.queryByText("Motif *")).toBeNull();
    await saisir(user, { type: "AJUSTEMENT", montant: "-10", motif: "   " });
    expect(screen.getByText("Motif *")).toBeTruthy();
    expect(screen.getByText("Indiquez le motif de l'ajustement.")).toBeTruthy();
    expect(mouvements()).toHaveLength(0);
  });
  it("reste facultatif pour une recharge", async () => {
    const user = userEvent.setup();
    render(<AdminSoldes />);
    await saisir(user, { montant: "50" });
    expect(await screen.findByText(/Mouvement enregistré/)).toBeTruthy();
  });
});

describe("Soldes : résultat négatif", () => {
  it("montre les montants et n'enregistre qu'après confirmation", async () => {
    const user = userEvent.setup();
    render(<AdminSoldes />);
    await saisir(user, { type: "AJUSTEMENT", montant: "-500", motif: "Correction" });
    const panneau = await screen.findByRole("alertdialog");
    for (const texte of ["Test Transporteur", "90 DT", "-500 DT", "-410 DT"]) expect(panneau.textContent).toContain(texte);
    expect(screen.queryByText(/Mouvement enregistré/)).toBeNull();
    await user.click(screen.getByText("Confirmer le solde négatif"));
    expect(await screen.findByText(/Mouvement enregistré/)).toBeTruthy();
    expect(mouvements().map((a) => a.corps.soldeNegatifConfirme)).toEqual([undefined, -410]);
  });
  it("annuler ou modifier le formulaire retire la confirmation", async () => {
    const user = userEvent.setup();
    render(<AdminSoldes />);
    await saisir(user, { type: "AJUSTEMENT", montant: "-500", motif: "Correction" });
    await screen.findByRole("alertdialog");
    await user.type(screen.getByLabelText(/^Montant/), "0");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(mouvements()).toHaveLength(1);
  });
});

it("Soldes : seul le résultat de la dernière action est affiché", async () => {
  const user = userEvent.setup();
  render(<AdminSoldes />);
  await saisir(user, { montant: "50" });
  await screen.findByText(/Mouvement enregistré/);
  await saisir(user, { id: "999", montant: "50" });
  expect(await screen.findByText("Transporteur introuvable.")).toBeTruthy();
  expect(screen.queryByText(/Mouvement enregistré/)).toBeNull();
});
