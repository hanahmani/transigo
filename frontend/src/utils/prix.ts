/** « DT », « € », ou le code de la devise. */
export const symboleDevise = (devise: string) => ({ TND: "DT", EUR: "€" } as Record<string, string>)[devise] ?? devise;

/** « 450 DT », « 1 200,50 € » selon la langue. */
export function formatPrix(montant: number, devise: string, langue: string) {
  const n = montant.toLocaleString(langue, { minimumFractionDigits: montant % 1 ? 2 : 0, maximumFractionDigits: 2 });
  return `${n} ${symboleDevise(devise)}`;
}

/** Commission sur un prix, arrondie au centime comme sur le serveur. */
export function commissionSur(prix: number, taux: number) {
  return Math.round(Number((prix * taux).toFixed(6))) / 100;
}
