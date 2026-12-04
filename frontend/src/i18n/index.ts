import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { ar } from "./ar";
import { fr } from "./fr";

const CLE_LANGUE = "transigo_langue";

function langueSauvegardee(): string {
  try {
    return localStorage.getItem(CLE_LANGUE) === "ar" ? "ar" : "fr";
  } catch {
    return "fr";
  }
}

/** L'arabe s'affiche de droite à gauche : on met à jour <html lang dir>. */
function appliquer(langue: string) {
  document.documentElement.lang = langue;
  document.documentElement.dir = langue === "ar" ? "rtl" : "ltr";
}

i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, ar: { translation: ar } },
  lng: langueSauvegardee(),
  fallbackLng: "fr",
  interpolation: { escapeValue: false },
});

appliquer(i18n.language);
i18n.on("languageChanged", (langue) => {
  appliquer(langue);
  try {
    localStorage.setItem(CLE_LANGUE, langue);
  } catch {
    // stockage indisponible : la langue ne sera pas mémorisée
  }
});

export default i18n;
