import { AxiosError, type AxiosResponse } from "axios";
import { describe, expect, it, vi } from "vitest";
import { adresseDuPoint, memeLieu } from "../api/carte";
import { erreursChamps, messageErreur } from "../api/client";
import i18n from "../i18n";
import { en } from "../i18n/en";
import { fr } from "../i18n/fr";
import { vehiculeATraiter } from "../types";
import { anneeVehiculeMax, lireNombre } from "../utils/nombre";

const validation = (erreurs: Record<string, string>) =>
  new AxiosError("refus", undefined, undefined, undefined, { status: 400, data: { erreurs } } as AxiosResponse);
const geocodeur = (reponse: unknown, ok = true) =>
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok, json: async () => reponse })));

describe("lireNombre", () => {
  it("accepte la virgule, le point et les espaces", () => {
    expect(lireNombre("12,5").valeur).toBe(12.5);
    expect(lireNombre("12.5").valeur).toBe(12.5);
    expect(lireNombre(" 1 200 ").valeur).toBe(1200);
    expect(lireNombre("")).toEqual({ valeur: null, erreur: null });
  });
  it("refuse ce qui n'est pas un nombre dans les limites", () => {
    for (const s of ["abc", "12abc", "1,2,3", "-", "1e3", "0x10"]) expect(lireNombre(s).erreur).toBe("nombre");
    expect(lireNombre("-4", { min: 1, entier: true }).erreur).toBe("min");
    expect(lireNombre("2,5", { entier: true }).erreur).toBe("entier");
    expect(lireNombre("61", { max: 60 }).erreur).toBe("max");
  });
});

describe("carte", () => {
  it("garde les coordonnées exactes du clic, le géocodage ne donne que le libellé", async () => {
    geocodeur({ lat: "34.7394361", lon: "10.7604024", name: "Sfax", display_name: "Sfax", address: { city: "Sfax", country: "Tunisie", country_code: "tn" } });
    const a = await adresseDuPoint(34.7012, 10.7345, "fr");
    expect(a).toMatchObject({ lat: 34.7012, lng: 10.7345, pays: "TN", libelle: "Sfax" });
  });
  it("distingue un point sans adresse d'une panne du service", async () => {
    geocodeur({ error: "Unable to geocode" });
    expect(await adresseDuPoint(36, 13, "fr")).toBeNull();
    geocodeur({}, false);
    await expect(adresseDuPoint(36, 10, "fr")).rejects.toThrow();
  });
  it("reconnaît deux lieux identiques", () => {
    const sfax = { lat: 34.7394, lng: 10.7604 };
    expect(memeLieu(sfax, { ...sfax })).toBe(true);
    expect(memeLieu(sfax, { lat: 34.7404, lng: 10.7604 })).toBe(false);
  });
});

describe("erreurs de l'API", () => {
  it("ajoute le nom du champ à un message qui ne le dit pas", async () => {
    const err = validation({ "marchandise.quantite": "doit être supérieur ou égal à 1" });
    expect(erreursChamps(err)).toEqual({ quantite: "Nombre de colis : doit être supérieur ou égal à 1" });
    expect(messageErreur(err)).toBe("Nombre de colis : doit être supérieur ou égal à 1");
    await i18n.changeLanguage("en");
    expect(messageErreur(validation({ "marchandise.quantite": "must be greater than or equal to 1" })))
      .toBe("Number of items: must be greater than or equal to 1");
  });
  it("laisse tel quel un message déjà complet", () => {
    expect(messageErreur(validation({ capaciteTonnes: "La capacité ne doit pas dépasser 60 tonnes" })))
      .toBe("La capacité ne doit pas dépasser 60 tonnes");
  });
});

describe("véhicules", () => {
  it("l'année maximale suit l'année en cours", () => {
    expect(anneeVehiculeMax(new Date(2026, 5, 1))).toBe(2027);
    expect(anneeVehiculeMax(new Date(2031, 0, 1))).toBe(2032);
  });
  it("un dossier en cours de vérification n'est pas à traiter", () => {
    expect(vehiculeATraiter({ etatConformite: "EN_VERIFICATION" })).toBe(false);
    expect(vehiculeATraiter({ etatConformite: "CONFORME" })).toBe(false);
    for (const e of ["A_COMPLETER", "NON_CONFORME", "EXPIRE_BIENTOT"] as const) {
      expect(vehiculeATraiter({ etatConformite: e })).toBe(true);
    }
  });
});

it("tous les textes existent en français et en anglais", () => {
  const cles = (o: object, p = ""): string[] =>
    Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? cles(v, `${p}${k}.`) : [p + k]));
  expect(cles(en).sort()).toEqual(cles(fr).sort());
});
