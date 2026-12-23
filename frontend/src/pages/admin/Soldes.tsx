import { useEffect, useState, type FormEvent } from "react";
import { messageErreur } from "../../api/client";
import { adminPortefeuilleApi, type SoldeAdmin } from "../../api/portefeuille";
import { useErreursChamps } from "../../utils/useErreursChamps";
import { formatPrix } from "../../components/annonce/affichage";
import { bouton, boutonSecondaire, carte, formatDate, inputClass, MessageErreur, MessageSucces } from "../../components/ui";
import type { MonPortefeuille, Page, TypeMouvement } from "../../types";
import { Pagination } from "../client/MesAnnonces";

/**
 * Soldes des transporteurs. Sans paiement en ligne, l'administrateur enregistre ici une recharge après avoir
 * reçu le paiement (virement, D17, espèces…), avec sa référence, ou corrige un solde (ajustement).
 */
export default function AdminSoldes() {
  const [page, setPage] = useState(0);
  const [liste, setListe] = useState<Page<SoldeAdmin> | null>(null);
  const [choisi, setChoisi] = useState<SoldeAdmin | null>(null);
  const [detail, setDetail] = useState<MonPortefeuille | null>(null);
  const [form, setForm] = useState({ id: "", type: "RECHARGE" as TypeMouvement, montant: "", devise: "TND", reference: "", motif: "" });
  const { erreurs, lire, signaler } = useErreursChamps();
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);

  const charger = () => adminPortefeuilleApi.soldes(page).then(setListe).catch((err) => setErreur(messageErreur(err)));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void charger(); }, [page]);

  async function voir(s: SoldeAdmin) {
    setChoisi(s);
    setForm({ ...form, id: String(s.transporteurId), devise: s.devise });
    setDetail(await adminPortefeuilleApi.detail(s.transporteurId));
  }

  async function enregistrer(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    const notees: Record<string, string> = {};
    const id = lire(notees, "id", "N° transporteur", form.id, { min: 1, entier: true });
    const montant = lire(notees, "montant", "Montant", form.montant, { min: form.type === "RECHARGE" ? 0.01 : -100000, max: 100000 });
    signaler(notees);
    if (id == null || montant == null) return;
    try {
      await adminPortefeuilleApi.crediter(id, {
        type: form.type, montant, devise: form.devise, reference: form.reference, motif: form.motif,
      });
      setSucces("Mouvement enregistré, le transporteur est prévenu.");
      setForm({ ...form, montant: "", reference: "", motif: "" });
      await charger();
      if (choisi) setDetail(await adminPortefeuilleApi.detail(choisi.transporteurId));
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-navy-900">Soldes des transporteurs</h1>
      <p className="mb-5 text-slate-500">Recharges après paiement et ajustements ; les soldes les plus bas en premier</p>
      {erreur && <div className="mb-3"><MessageErreur>{erreur}</MessageErreur></div>}
      {succes && <div className="mb-3"><MessageSucces>{succes}</MessageSucces></div>}

      <form onSubmit={enregistrer} className={`${carte} mb-5 grid gap-3 p-4 sm:grid-cols-6`}>
        <label className="block sm:col-span-1">
          <span className="mb-1 block text-xs text-slate-500">N° transporteur *</span>
          <input required inputMode="numeric" aria-invalid={!!erreurs.id} className={inputClass} value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} />
          {erreurs.id && <span role="alert" className="mt-1 block text-xs text-red-700">{erreurs.id}</span>}
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-500">Type</span>
          <select className={inputClass} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as TypeMouvement })}>
            <option value="RECHARGE">Recharge</option>
            <option value="AJUSTEMENT">Ajustement (±)</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-500">Montant *</span>
          <input required inputMode="decimal" aria-invalid={!!erreurs.montant} className={inputClass} value={form.montant} onChange={(e) => setForm({ ...form, montant: e.target.value })} />
          {erreurs.montant && <span role="alert" className="mt-1 block text-xs text-red-700">{erreurs.montant}</span>}
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-500">Devise</span>
          <select className={inputClass} value={form.devise} onChange={(e) => setForm({ ...form, devise: e.target.value })}>
            <option>TND</option><option>EUR</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-500">Référence du paiement</span>
          <input maxLength={100} className={inputClass} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-500">Motif</span>
          <input maxLength={255} className={inputClass} value={form.motif} onChange={(e) => setForm({ ...form, motif: e.target.value })} />
        </label>
        <div className="sm:col-span-6"><button type="submit" className={bouton}>Enregistrer le mouvement</button></div>
      </form>

      <div className="grid gap-4 lg:grid-cols-2">
        <ul className={`${carte} divide-y divide-slate-100`}>
          {liste?.contenu.length === 0 && <li className="p-5 text-sm text-slate-500">Aucun portefeuille pour le moment</li>}
          {liste?.contenu.map((s) => (
            <li key={`${s.transporteurId}-${s.devise}`}>
              <button onClick={() => voir(s)} className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-start text-sm hover:bg-slate-50 ${choisi === s ? "bg-slate-50" : ""}`}>
                <span><span className="block font-medium text-navy-900">n° {s.transporteurId} · {s.transporteur}</span><span className="text-xs text-slate-500">{s.telephone}</span></span>
                <span className={`font-semibold ${s.solde < 0 ? "text-red-700" : "text-navy-900"}`}>{formatPrix(s.solde, s.devise, "fr")}</span>
              </button>
            </li>
          ))}
        </ul>
        {detail && choisi && (
          <div className={`${carte} p-4`}>
            <div className="mb-2 flex items-center justify-between">
              <p className="font-semibold text-navy-900">{choisi.transporteur}</p>
              <button className={boutonSecondaire} onClick={() => { setChoisi(null); setDetail(null); }}>Fermer</button>
            </div>
            <ul className="divide-y divide-slate-100 text-sm">
              {detail.mouvements.contenu.map((m) => (
                <li key={m.id} className="flex justify-between gap-3 py-2">
                  <span>{m.type} · {formatDate(m.creeLe)}{m.reference ? ` · ${m.reference}` : ""}</span>
                  <span className={m.montant < 0 ? "text-red-700" : "text-green-700"}>{formatPrix(m.montant, m.devise, "fr")}</span>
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
