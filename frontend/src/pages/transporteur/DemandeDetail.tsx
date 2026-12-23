import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { Lock, Phone } from "lucide-react";
import { filApi, offresApi } from "../../api/annonces";
import { messageErreur } from "../../api/client";
import { useErreursChamps } from "../../utils/useErreursChamps";
import { flotteApi } from "../../api/flotte";
import { useLibelle } from "../../api/referentiel";
import { BadgeStatutOffre, DetailsService, formatJour, formatPrix, Trajet } from "../../components/annonce/affichage";
import { CarteTrajet } from "../../components/annonce/CarteTrajet";
import { iconeActivite } from "../../components/auth/AuthUI";
import { bouton, boutonSecondaire, carte, inputClass, MessageErreur, MessageSucces } from "../../components/ui";
import type { Annonce, Offre, Vehicule } from "../../types";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function DemandeDetail() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const [annonce, setAnnonce] = useState<Annonce | null>(null);
  const [offre, setOffre] = useState<Offre | null>(null);
  const [vehicules, setVehicules] = useState<Vehicule[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);
  const [edition, setEdition] = useState(false);

  const charger = useCallback(async () => {
    try {
      const a = await filApi.detail(Number(id));
      setAnnonce(a);
      // L'offre déjà faite sur cette annonce, s'il y en a une
      setOffre(a.monOffre ? await offresApi.monOffre(a.id) : null);
      const flotte = await flotteApi.mesVehicules();
      setVehicules(flotte.filter((v) => v.utilisable && v.activite === a.activite
        && (a.categories.length === 0 || a.categories.some((c) => c.id === v.categorie.id))));
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }, [id]);

  useEffect(() => { void charger(); }, [charger]);

  async function action(f: () => Promise<unknown>, message: string) {
    setErreur(null);
    try {
      await f();
      setSucces(message);
      setEdition(false);
      await charger();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  if (!annonce) {
    return (
      <div className="space-y-4">
        <Link to="/transporteur/demandes" className="text-sm text-navy-700 hover:underline">← {t("annonces.fil.titre")}</Link>
        {erreur ? <MessageErreur>{erreur}</MessageErreur> : <p className="text-slate-500">{t("app.chargement")}</p>}
      </div>
    );
  }

  const Icone = iconeActivite[annonce.activite];
  const surPlace = annonce.details.remorquage?.service === "DEPANNAGE_SUR_PLACE";
  const ouverte = annonce.statut === "PUBLIEE" || annonce.statut === "OFFRES_RECUES";
  const peutProposer = ouverte && (!offre || offre.statut === "ENVOYEE" || offre.statut === "RETIREE");

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link to="/transporteur/demandes" className="text-sm text-navy-700 hover:underline">← {t("annonces.fil.titre")}</Link>
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-700"><Icone size={22} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-navy-900 sm:text-2xl">{t(`annonces.services.${annonce.activite}`)}</h1>
          <p className="text-sm text-slate-500">{t("annonces.detail.client", { client: annonce.client })}</p>
        </div>
        {offre && <BadgeStatutOffre statut={offre.statut} />}
      </div>

      {succes && <MessageSucces>{succes}</MessageSucces>}
      {erreur && <MessageErreur>{erreur}</MessageErreur>}

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:order-2 lg:col-span-2">
          {/* Course gagnée : coordonnées du client et avancement */}
          {offre?.statut === "ACCEPTEE" && annonce.contact && (
            <section className={`${carte} space-y-3 p-4 sm:p-5`}>
              <h2 className="font-semibold text-navy-900">{t("offres.transporteur.gagnee")}</h2>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="font-semibold text-navy-900">{annonce.contact.nom}</p>
                <p className="text-sm text-slate-600">{formatPrix(offre.prix, offre.devise, i18n.language)} · {formatJour(offre.date, i18n.language, offre.heure)}</p>
                {offre.commission != null && offre.commission > 0 && (
                  <p className="text-xs text-slate-500">{t("offres.transporteur.commission", { montant: formatPrix(offre.commission, offre.devise, i18n.language) })}</p>
                )}
              </div>
              {annonce.contact.telephone && (
                <a href={`tel:${annonce.contact.telephone}`} className={`${bouton} flex w-full items-center justify-center gap-2`}>
                  <Phone size={18} aria-hidden="true" /> {annonce.contact.telephone}
                </a>
              )}
              {annonce.statut === "CONFIRMEE" && (
                <button className={`${boutonSecondaire} w-full`} onClick={() => action(() => offresApi.demarrer(offre.id), t("offres.transporteur.demarree"))}>
                  {t("offres.transporteur.demarrer")}
                </button>
              )}
              {annonce.statut === "EN_COURS" && (
                <button className={`${boutonSecondaire} w-full`} onClick={() => action(() => offresApi.livrer(offre.id), t("offres.transporteur.livree"))}>
                  {t("offres.transporteur.livrer")}
                </button>
              )}
              {(annonce.statut === "LIVREE" || annonce.statut === "CLOTUREE") && (
                <p className="text-sm text-green-700">{t(`annonces.statuts.${annonce.statut}`)}</p>
              )}
            </section>
          )}

          {/* Offre envoyée : résumé, modifier, retirer */}
          {offre && offre.statut === "ENVOYEE" && !edition && (
            <section className={`${carte} space-y-3 p-4 sm:p-5`}>
              <h2 className="font-semibold text-navy-900">{t("offres.transporteur.votreOffre")}</h2>
              <p className="text-2xl font-bold text-navy-900">{formatPrix(offre.prix, offre.devise, i18n.language)}</p>
              <p className="text-sm text-slate-600">{formatJour(offre.date, i18n.language, offre.heure)}</p>
              {offre.message && <p className="whitespace-pre-line rounded-lg bg-slate-50 p-2.5 text-sm">{offre.message}</p>}
              <p className="text-xs text-slate-500">{t("offres.transporteur.attente")}</p>
              <div className="flex gap-2">
                <button className={`${boutonSecondaire} flex-1`} onClick={() => setEdition(true)}>{t("offres.transporteur.modifier")}</button>
                <button className={`${boutonSecondaire} flex-1`} onClick={() => action(() => offresApi.retirer(offre.id), t("offres.transporteur.retiree"))}>
                  {t("offres.transporteur.retirer")}
                </button>
              </div>
            </section>
          )}

          {offre && ["REFUSEE", "EXPIREE", "ANNULEE"].includes(offre.statut) && (
            <p className={`${carte} p-4 text-sm text-slate-600`}>{t(`offres.transporteur.etat.${offre.statut}`)}</p>
          )}

          {peutProposer && (!offre || offre.statut === "RETIREE" || edition) && (
            <FormulaireOffre annonce={annonce} vehicules={vehicules} initiale={edition ? offre : null}
                             onAnnuler={edition ? () => setEdition(false) : undefined}
                             onEnvoyer={(data) => action(() => offresApi.envoyer(annonce.id, data),
                               t(offre ? "offres.transporteur.modifiee" : "offres.transporteur.envoyee"))} />
          )}

          <p className="flex gap-2 px-1 text-xs text-slate-500">
            <Lock size={14} className="mt-0.5 shrink-0" aria-hidden="true" /> {t("annonces.detail.coordonnees")}
          </p>
        </div>

        <div className="space-y-4 lg:order-1 lg:col-span-3">
          <CarteTrajet depart={annonce.depart} arrivee={surPlace ? null : annonce.arrivee} calculer className="h-72 sm:h-96" />
          <div className={`${carte} p-4 sm:p-5`}><Trajet annonce={annonce} /></div>
          <div className={`${carte} px-4 py-2 sm:px-5`}><DetailsService annonce={annonce} /></div>
        </div>
      </div>
    </div>
  );
}

function FormulaireOffre({ annonce, vehicules, initiale, onEnvoyer, onAnnuler }: {
  annonce: Annonce;
  vehicules: Vehicule[];
  initiale: Offre | null;
  onEnvoyer: (data: { prix: number; date: string; heure: string | null; vehiculeId: number; message: string }) => Promise<void>;
  onAnnuler?: () => void;
}) {
  const { t } = useTranslation();
  const { libelle } = useLibelle();
  const { erreurs, lire, signaler } = useErreursChamps();
  const [prix, setPrix] = useState(initiale ? String(initiale.prix) : "");
  const [date, setDate] = useState(initiale?.date ?? (annonce.date < iso(new Date()) ? iso(new Date()) : annonce.date));
  const [heure, setHeure] = useState(initiale?.heure?.slice(0, 5) ?? annonce.heure?.slice(0, 5) ?? "");
  const [vehiculeId, setVehiculeId] = useState<number | null>(initiale?.vehicule.id ?? vehicules[0]?.id ?? null);
  const [message, setMessage] = useState(initiale?.message ?? "");
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (vehiculeId == null && vehicules.length) setVehiculeId(vehicules[0].id);
  }, [vehicules, vehiculeId]);

  async function envoyer(e: FormEvent) {
    e.preventDefault();
    const notees: Record<string, string> = {};
    const montant = lire(notees, "prix", t("offres.transporteur.prix"), prix, { min: 1, max: 1000000 });
    signaler(notees);
    if (!vehiculeId || montant == null) return;
    setEnvoi(true);
    try {
      await onEnvoyer({ prix: montant, date, heure: heure || null, vehiculeId, message });
    } finally {
      setEnvoi(false);
    }
  }

  const max = new Date(`${annonce.date}T00:00:00`);
  max.setDate(max.getDate() + 7);

  return (
    <form onSubmit={envoyer} className={`${carte} space-y-3 p-4 sm:p-5`}>
      <h2 className="font-semibold text-navy-900">{t(initiale ? "offres.transporteur.modifier" : "offres.transporteur.proposer")}</h2>
      {vehicules.length === 0 ? (
        <p className="text-sm text-amber-700">{t("offres.transporteur.aucunVehicule")}</p>
      ) : (
        <>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">{t("offres.transporteur.prix")} *</span>
            <input required inputMode="decimal" aria-invalid={!!erreurs.prix} className={`${inputClass} text-lg font-semibold`} value={prix}
                   placeholder="350" onChange={(e) => setPrix(e.target.value)} />
            {erreurs.prix && <span role="alert" className="mt-1 block text-xs text-red-700">{erreurs.prix}</span>}
            <span className="mt-1 block text-xs text-slate-500">{t("offres.transporteur.prixAide")}</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block min-w-0">
              <span className="mb-1 block text-sm font-medium">{t("offres.transporteur.date")} *</span>
              <input type="date" required min={iso(new Date())} max={iso(max)} className={inputClass} value={date}
                     onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="block min-w-0">
              <span className="mb-1 block text-sm font-medium">{t("offres.transporteur.heure")}</span>
              <input type="time" className={inputClass} value={heure} onChange={(e) => setHeure(e.target.value)} />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">{t("offres.transporteur.vehicule")} *</span>
            <select className={inputClass} value={vehiculeId ?? ""} onChange={(e) => setVehiculeId(Number(e.target.value))}>
              {vehicules.map((v) => <option key={v.id} value={v.id}>{libelle(v.categorie)} · {v.immatriculation}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">{t("offres.transporteur.message")}</span>
            <textarea rows={3} maxLength={500} className={inputClass} value={message}
                      placeholder={t("offres.transporteur.messagePh")} onChange={(e) => setMessage(e.target.value)} />
          </label>
          <div className="flex gap-2">
            {onAnnuler && <button type="button" className={`${boutonSecondaire} flex-1`} onClick={onAnnuler}>{t("annonces.detail.garder")}</button>}
            <button type="submit" disabled={envoi || !prix} className={`${bouton} flex-1`}>
              {t(initiale ? "offres.transporteur.enregistrer" : "offres.transporteur.envoyer")}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
