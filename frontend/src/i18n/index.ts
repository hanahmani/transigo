import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { en } from "./en";
import { fr } from "./fr";

const CLE_LANGUE = "transigo_langue";
export const LANGUES = ["fr", "en"] as const;

/** Langue mémorisée, sinon celle du navigateur (anglais si elle n'est pas le français). */
function langueInitiale(): string {
  try {
    const sauvegardee = localStorage.getItem(CLE_LANGUE);
    if (sauvegardee === "fr" || sauvegardee === "en") return sauvegardee;
  } catch {
    // stockage indisponible
  }
  return navigator.language?.toLowerCase().startsWith("fr") ? "fr" : "en";
}

i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, en: { translation: en } },
  lng: langueInitiale(),
  fallbackLng: "fr",
  interpolation: { escapeValue: false },
});

document.documentElement.lang = i18n.language;
i18n.on("languageChanged", (langue) => {
  document.documentElement.lang = langue;
  try {
    localStorage.setItem(CLE_LANGUE, langue);
  } catch {
    // stockage indisponible : la langue ne sera pas mémorisée
  }
});

export default i18n;
