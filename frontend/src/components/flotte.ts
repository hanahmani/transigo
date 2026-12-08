import i18n, { type TFunction } from "i18next";
import type { Vehicule } from "../types";

/** Capacité lisible selon l'activité : "12 t · 20 m³", "3,5 t remorquables" ou "49 places". */
export function resumeCapacite(v: Vehicule, t: TFunction): string {
  const n = (x: number) => x.toLocaleString(i18n.language, { maximumFractionDigits: 1 });
  if (v.activite === "BUS") return v.nbPlaces != null ? t("flotte.places", { n: v.nbPlaces }) : "—";
  if (v.activite === "REMORQUAGE")
    return v.capaciteTonnes != null ? t("flotte.tonnesRemorquables", { n: n(v.capaciteTonnes) }) : "—";
  const parties = [
    v.capaciteTonnes != null ? t("flotte.tonnes", { n: n(v.capaciteTonnes) }) : null,
    v.volumeM3 != null ? t("flotte.volume", { n: n(v.volumeM3) }) : null,
  ].filter(Boolean);
  return parties.length ? parties.join(" · ") : "—";
}
