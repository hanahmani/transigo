import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { codeErreur, detailsErreur, erreursChamps, messageErreur } from "../../api/client";
import { adminPortefeuilleApi, type SoldeAConfirmer, type SoldeAdmin } from "../../api/portefeuille";
import { useErreursChamps } from "../../utils/useErreursChamps";
import { formatPrix } from "../../components/annonce/affichage";
import { bouton, boutonDanger, boutonSecondaire, carte, formatDate, inputClass, MessageErreur, MessageSucces } from "../../components/ui";
import type { MonPortefeuille, Page, TypeMouvement } from "../../types";
import { Pagination } from "../client/MesAnnonces";

/**
 * Soldes des transporteurs. Sans paiement en ligne, l'administrateur enregistre ici une recharge après avoir
 * reçu le paiement (virement, D17, espèces…), avec sa référence, ou corrige un solde (ajustement).
 */
export default function AdminSoldes() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(0);
  const [liste, setListe] = useState<Page<SoldeAdmin> | null>(null);
  const [choisi, setChoisi] = useState<SoldeAdmin | null>(null);
  const [detail, setDetail] = useState<MonPortefeuille | null>(null);
  const [form, setForm] = useState({ id: "", type: "RECHARGE" as TypeMouvement, montant: "", devise: "TND", reference: "", motif: "" });
  const { erreurs, lire, signaler } = useErreursChamps();
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);
  const [aConfirmer, setAConfirmer] = useState<SoldeAConfirmer | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const ajustement = form.type === "AJUSTEMENT";

  const charger = () => adminPortefeuilleApi.soldes(page).then(setListe).catch((err) => setErreur(messageErreur(err)));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void charger(); }, [page]);

  /** Un seul résultat à l'écran : celui de la dernière action. */
  function effacerMessages() {
    setErreur(null);
    setSucces(null);
    setAConfirmer(null);
  }

  /** Une confirmation affichée ne vaut plus si le formulaire change. */
  function modifier(champs: Partial<typeof form>) {
    setForm({ ...form, ...champs });
    setAConfirmer(null);
  }

  async function voir(s: SoldeAdmin) {
    effacerMessages();
    setChoisi(s);
    modifier({ id: String(s.transporteurId), devise: s.devise });
    try {
      setDetail(await adminPortefeuilleApi.detail(s.transporteurId));
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  async function enregistrer(soldeNegatifConfirme?: number) {
    effacerMessages();
    const notees: Record<string, string> = {};
    const id = lire(notees, "id", t("admin.soldes.numero"), form.id, { min: 1, entier: true });
    const montant = lire(notees, "montant", t("admin.soldes.montant"), form.montant, { min: ajustement ? -100000 : 0.01, max: 100000 });
    if (ajustement && !form.motif.trim()) notees.motif = t("erreursApi.MOTIF_OBLIGATOIRE");
    signaler(notees);
    if (id == null || montant == null || Object.keys(notees).length) return;
    setEnvoi(true);
    try {
      await adminPortefeuilleApi.crediter(id, {
        type: form.type, montant, devise: form.devise, reference: form.reference, motif: form.motif, soldeNegatifConfirme,
      });
      setSucces(t("admin.soldes.enregistre"));
      setForm({ ...form, montant: "", reference: "", motif: "" });
      await charger();
      if (choisi) setDetail(await adminPortefeuilleApi.detail(choisi.transporteurId));
    } catch (err) {
      const solde = codeErreur(err) === "CONFIRMATION_SOLDE_NEGATIF" ? detailsErreur<SoldeAConfirmer>(err) : null;
      if (solde) return setAConfirmer(solde);
      signaler(erreursChamps(err));
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-navy-900">{t("admin.soldes.titre")}</h1>
      <p className="mb-5 text-slate-500">{t("admin.soldes.sousTitre")}</p>
      {erreur && <div className="mb-3"><MessageErreur>{erreur}</MessageErreur></div>}
      {succes && <div className="mb-3"><MessageSucces>{succes}</MessageSucces></div>}

      <form onSubmit={(e) => { e.preventDefault(); void enregistrer(); }} className={`${carte} mb-5 grid gap-3 p-4 sm:grid-cols-6`}>
        <label className="block sm:col-span-1">
          <span className="mb-1 block text-xs text-slate-500">{t("admin.soldes.numero")} *</span>
          <input required inputMode="numeric" aria-invalid={!!erreurs.id} className={inputClass} value={form.id} onChange={(e) => modifier({ id: e.target.value })} />
          {erreurs.id && <span role="alert" className="mt-1 block text-xs text-red-700">{erreurs.id}</span>}
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-500">{t("admin.soldes.type")}</span>
          <select className={inputClass} value={form.type} onChange={(e) => modifier({ type: e.target.value as TypeMouvement })}>
            <option value="RECHARGE">{t("portefeuille.types.RECHARGE")}</option>
            <option value="AJUSTEMENT">{t("portefeuille.types.AJUSTEMENT")} (±)</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-500">{t("admin.soldes.montant")} *</span>
          <input required inputMode="decimal" aria-invalid={!!erreurs.montant} className={inputClass} value={form.montant} onChange={(e) => modifier({ montant: e.target.value })} />
          {erreurs.montant && <span role="alert" className="mt-1 block text-xs text-red-700">{erreurs.montant}</span>}
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-500">{t("admin.soldes.devise")}</span>
          <select className={inputClass} value={form.devise} onChange={(e) => modifier({ devise: e.target.value })}>
            <option>TND</option><option>EUR</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-500">{t("admin.soldes.reference")}</span>
          <input maxLength={100} className={inputClass} value={form.reference} onChange={(e) => modifier({ reference: e.target.value })} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-500">{t("admin.soldes.motif")}{ajustement && " *"}</span>
          <input maxLength={255} aria-required={ajustement} aria-invalid={!!erreurs.motif} className={inputClass} value={form.motif} onChange={(e) => modifier({ motif: e.target.value })} />
          {erreurs.motif && <span role="alert" className="mt-1 block text-xs text-red-700">{erreurs.motif}</span>}
        </label>
        <div className="sm:col-span-6"><button type="submit" disabled={envoi || !!aConfirmer} className={bouton}>{t("admin.soldes.enregistrer")}</button></div>
      </form>

      {aConfirmer && (
        <section role="alertdialog" aria-labelledby="titre-confirmation" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <h2 id="titre-confirmation" className="font-semibold">{t("admin.soldes.negatifTitre", { nom: aConfirmer.transporteur })}</h2>
          <dl className="mt-3 grid gap-3 sm:grid-cols-3">
            {([["soldeActuel", aConfirmer.soldeActuel], ["montant", aConfirmer.montant], ["nouveauSolde", aConfirmer.nouveauSolde]] as const).map(([cle, valeur]) => (
              <div key={cle}>
                <dt className="text-xs">{t(`admin.soldes.${cle}`)}</dt>
                <dd className="font-semibold">{formatPrix(valeur, aConfirmer.devise, i18n.language)}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" autoFocus className={boutonSecondaire} onClick={() => setAConfirmer(null)}>{t("admin.annuler")}</button>
            <button type="button" disabled={envoi} className={boutonDanger} onClick={() => enregistrer(aConfirmer.nouveauSolde)}>{t("admin.soldes.confirmerNegatif")}</button>
          </div>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <ul className={`${carte} divide-y divide-slate-100`}>
          {liste?.contenu.length === 0 && <li className="p-5 text-sm text-slate-500">{t("admin.soldes.aucun")}</li>}
          {liste?.contenu.map((s) => (
            <li key={`${s.transporteurId}-${s.devise}`}>
              <button onClick={() => voir(s)} className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-start text-sm hover:bg-slate-50 ${choisi === s ? "bg-slate-50" : ""}`}>
                <span><span className="block font-medium text-navy-900">{t("admin.numero", { id: s.transporteurId })} · {s.transporteur}</span><span className="text-xs text-slate-500">{s.telephone}</span></span>
                <span className={`font-semibold ${s.solde < 0 ? "text-red-700" : "text-navy-900"}`}>{formatPrix(s.solde, s.devise, i18n.language)}</span>
              </button>
            </li>
          ))}
        </ul>
        {detail && choisi && (
          <div className={`${carte} p-4`}>
            <div className="mb-2 flex items-center justify-between">
              <p className="font-semibold text-navy-900">{choisi.transporteur}</p>
              <button className={boutonSecondaire} onClick={() => { setChoisi(null); setDetail(null); }}>{t("admin.fermer")}</button>
            </div>
            <ul className="divide-y divide-slate-100 text-sm">
              {detail.mouvements.contenu.map((m) => (
                <li key={m.id} className="flex justify-between gap-3 py-2">
                  <span>{t(`portefeuille.types.${m.type}`)} · {formatDate(m.creeLe)}{m.reference ? ` · ${m.reference}` : ""}{m.motif ? ` · ${m.motif}` : ""}</span>
                  <span className={m.montant < 0 ? "text-red-700" : "text-green-700"}>{formatPrix(m.montant, m.devise, i18n.language)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {liste && <Pagination page={liste.page} totalPages={liste.totalPages} onPage={setPage} />}
    </>
  );
}
