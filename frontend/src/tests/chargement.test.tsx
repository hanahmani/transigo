import { render, screen } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LimiteErreur } from "../components/LimiteErreur";
import { chargerPage } from "../utils/chargement";

const echec = () => Promise.reject(new TypeError("Failed to fetch dynamically imported module"));
const site = (script: string) => vi.stubGlobal("fetch", vi.fn(async () => ({
  ok: true, text: async () => `<html><head><script type="module" src="${script}"></script></head></html>`,
})));

beforeEach(() => {
  sessionStorage.clear();
  document.head.innerHTML = '<script type="module" src="/assets/index-ancien.js"></script>';
});

describe("fichier de page introuvable", () => {
  it("recharge une seule fois après une nouvelle mise en ligne", async () => {
    site("/assets/index-nouveau.js");
    const recharger = vi.fn();
    void chargerPage(echec, recharger);
    await vi.waitFor(() => expect(recharger).toHaveBeenCalledTimes(1));
    await expect(chargerPage(echec, recharger)).rejects.toThrow(); // toujours en échec : écran d'erreur, pas de boucle
    expect(recharger).toHaveBeenCalledTimes(1);
  });
  it("ne recharge pas si la version est la même ou si le serveur est coupé", async () => {
    const recharger = vi.fn();
    site("/assets/index-ancien.js");
    await expect(chargerPage(echec, recharger)).rejects.toThrow();
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))));
    await expect(chargerPage(echec, recharger)).rejects.toThrow();
    expect(recharger).not.toHaveBeenCalled();
  });
});

it("affiche un écran d'erreur, effacé en changeant de page", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const Panne = () => { throw new Error("panne"); };
  render(
    <MemoryRouter initialEntries={["/panne"]}>
      <Link to="/ok">Ailleurs</Link>
      <LimiteErreur><Routes><Route path="/panne" element={<Panne />} /><Route path="/ok" element={<p>Page ok</p>} /></Routes></LimiteErreur>
    </MemoryRouter>);
  expect(screen.getByText("Impossible de charger la page")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Recharger" })).toBeTruthy();
  screen.getByText("Ailleurs").click();
  expect(await screen.findByText("Page ok")).toBeTruthy();
});
