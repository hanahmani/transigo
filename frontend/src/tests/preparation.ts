import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { api } from "../api/client";
import i18n from "../i18n";

// Les tests n'appellent jamais le vrai backend : chaque test simule les réponses dont il a besoin
api.defaults.adapter = (config) => Promise.reject(new Error(`Appel non simulé : ${config.url}`));

beforeEach(async () => { await i18n.changeLanguage("fr"); });
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
