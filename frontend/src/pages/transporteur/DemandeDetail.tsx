import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { Lock, Phone } from "lucide-react";
import { filApi, offresApi } from "../../api/annonces";
import { codeErreur, messageErreur } from "../../api/client";
import { lireNombre } from "../../utils/nombre";
import { commissionSur } from "../../utils/prix";
import { useErreursChamps } from "../../utils/useErreursChamps";
import { flotteApi } from "../../api/flotte";
import { useLibelle, useReferentiel, useTauxCommission } from "../../api/referentiel";
import { BadgeStatutAnnonce, BadgeStatutOffre, DetailsService, estSurPlace, formatJour, formatJourCourt, formatPrix, SuiviCourse, symboleDevise, Trajet } from "../../components/annonce/affichage";
import { CarteTrajet } from "../../components/annonce/CarteTrajet";
import { iconeActivite } from "../../components/auth/AuthUI";
import { bouton, boutonSecondaire, carte, formatNombre, inputClass, MessageErreur, MessageSucces } from "../../components/ui";
import type { Annonce, Occupation, Offre, Vehicule } from "../../types";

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
  const [aConfirmer, setAConfirmer] = useState<"demarrer" | "livrer" | "retirer" | null>(null);
  const [envoi, setEnvoi] = useState(false);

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
    if (envoi) return;
    setEnvoi(true);
    setErreur(null);
    setSucces(null);
    try {
      await f();
      setSucces(message);
      setEdition(false);
      setAConfirmer(null);
      await charger();
    } catch (err) {
      setErreur(messageErreur(err));
      // La course a changé entre-temps (annulée, déjà commencée…) : on montre son état réel
      const code = codeErreur(err) ?? "";
      if (code.startsWith("COURSE_") || code === "OFFRE_CLOSE") setAConfirmer(null);
      if (code.startsWith("COURSE_") || code === "OFFRE_CLOSE" || code === "DEPART_ANTICIPE") await charger();
    } finally {
      setEnvoi(false);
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
  const surPlace = estSurPlace(annonce);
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
        {offre && (offre.statut === "ACCEPTEE" ? <BadgeStatutAnnonce statut={annonce.statut} /> : <BadgeStatutOffre statut={offre.statut} />)}
      </div>

      {succes && <MessageSucces>{succes}</MessageSucces>}
      {erreur && <MessageErreur>{erreur}</MessageErreur>}

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:order-2 lg:col-span-2">
          {/* Course gagnée : coordonnées du client et avancement */}
          {offre?.statut === "ACCEPTEE" && annonce.contact && (
            <section className={`${carte} space-y-3 p-4 sm:p-5`}>
              <h2 className="font-semibold text-navy-900">{t(`offres.transporteur.course.${annonce.statut}`)}</h2>
              <SuiviCourse annonce={annonce} />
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
              {annonce.statut === "CONFIRMEE" && (aConfirmer === "demarrer" ? (
                <Confirmation envoi={envoi} onGarder={() => setAConfirmer(null)} oui={t("offres.transporteur.ouiDemarrer")}
                              question={offre.departAnticipe
                                ? t("offres.transporteur.confirmerAnticipe", { date: formatJourCourt(offre.date, i18n.language) })
                                : t("offres.transporteur.confirmerDemarrer")}
                              onOui={() => action(() => offresApi.demarrer(offre.id, offre.departAnticipe), t("offres.transporteur.demarree"))} />
              ) : (
                <button className={`${boutonSecondaire} w-full`} onClick={() => setAConfirmer("demarrer")}>{t("offres.transporteur.demarrer")}</button>
              ))}
              {annonce.statut === "EN_COURS" && (aConfirmer === "livrer" ? (
                <Confirmation envoi={envoi} onGarder={() => setAConfirmer(null)} oui={t("offres.transporteur.ouiLivrer")}
                              question={t("offres.transporteur.confirmerLivrer")}
                              onOui={() => action(() => offresApi.livrer(offre.id), t("offres.transporteur.livree"))} />
              ) : (
                <button className={`${boutonSecondaire} w-full`} onClick={() => setAConfirmer("livrer")}>{t("offres.transporteur.livrer")}</button>
              ))}
              {annonce.statut === "LIVREE" && <p className="text-sm text-slate-600">{t("offres.transporteur.attenteCloture")}</p>}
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
              {aConfirmer === "retirer" ? (
                <Confirmation envoi={envoi} onGarder={() => setAConfirmer(null)} oui={t("offres.transporteur.ouiRetirer")}
                              question={t("offres.transporteur.confirmerRetirer")}
                              onOui={() => action(() => offresApi.retirer(offre.id), t("offres.transporteur.retiree"))} />
              ) : (
                <div className="flex gap-2">
                  <button className={`${boutonSecondaire} flex-1`} onClick={() => setEdition(true)}>{t("offres.transporteur.modifier")}</button>
                  <button className={`${boutonSecondaire} flex-1`} onClick={() => setAConfirmer("retirer")}>{t("offres.transporteur.retirer")}</button>
                </div>
              )}
            </section>
          )}

          {offre && ["REFUSEE", "EXPIREE", "ANNULEE"].includes(offre.statut) && (
            <p className={`${carte} p-4 text-sm text-slate-600`}>{t(`offres.transporteur.etat.${offre.statut}`)}</p>
          )}

          {peutProposer && (!offre || offre.statut === "RETIREE" || edition) && (
            <FormulaireOffre annonce={annonce} vehicules={vehicules} initiale={edition ? offre : null}
                             onAnnuler={edition ? () => setEdition(false) : undefined}
                             onEnvoyer={(data) => action(() => offresApi.envoyer(annonce.id, data),
                               t(offre?.statut === "ENVOYEE" ? "offres.transporteur.modifiee" : "offres.transporteur.envoyee"))} />
          )}

          {peutProposer && (
            <p className="flex gap-2 px-1 text-xs text-slate-500">
              <Lock size={14} className="mt-0.5 shrink-0" aria-hidden="true" /> {t("annonces.detail.coordonnees")}
            </p>
          )}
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

/** Confirmation dans la page, sur le modèle de « Choisir cette offre ». */
function Confirmation({ question, oui, envoi, onOui, onGarder }: {
  question: string; oui: string; envoi: boolean; onOui: () => void; onGarder: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="space-y-2" role="group" aria-label={question}>
      <p className="text-sm text-slate-700">{question}</p>
      <div className="flex gap-2">
        <button type="button" className={`${boutonSecondaire} flex-1`} disabled={envoi} onClick={onGarder}>{t("annonces.detail.garder")}</button>
        <button type="button" className={`${bouton} flex-1`} disabled={envoi} onClick={onOui}>{oui}</button>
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
  const { t, i18n } = useTranslation();
  const { libelle } = useLibelle();
  const { pays } = useReferentiel();
  // Même règle que le serveur : la devise du pays de départ
  const devise = pays.find((p) => p.code === annonce.depart.pays)?.devise ?? "TND";
  const { erreurs, lire, signaler } = useErreursChamps();
  const [prix, setPrix] = useState(initiale ? String(initiale.prix) : "");
  const taux = useTauxCommission();
  const prixLu = lireNombre(prix, { min: 1, max: 1000000 }).valeur;
  const commission = taux === null || prixLu === null ? null : commissionSur(prixLu, taux);
  const [date, setDate] = useState(initiale?.date ?? (annonce.date < iso(new Date()) ? iso(new Date()) : annonce.date));
  const [heure, setHeure] = useState(initiale?.heure?.slice(0, 5) ?? annonce.heure?.slice(0, 5) ?? "");
  const [vehiculeId, setVehiculeId] = useState<number | null>(initiale?.vehicule.id ?? vehicules[0]?.id ?? null);
  const [message, setMessage] = useState(initiale?.message ?? "");
  const [envoi, setEnvoi] = useState(false);

  // Avertissement seulement : plusieurs petits trajets peuvent tenir dans la même journée
  const [occupations, setOccupations] = useState<Occupation[]>([]);
  useEffect(() => { offresApi.occupations().then(setOccupations).catch(() => undefined); }, []);
  const dejaPris = occupations.some((o) => o.vehiculeId === vehiculeId && o.date === date && o.annonceId !== annonce.id);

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
            <span className="relative block">
              <input required inputMode="decimal" aria-invalid={!!erreurs.prix} className={`${inputClass} pe-14 text-lg font-semibold`} value={prix}
                     placeholder="350" onChange={(e) => setPrix(e.target.value)} />
              <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center font-semibold text-slate-500">{symboleDevise(devise)}</span>
            </span>
            {erreurs.prix && <span role="alert" className="mt-1 block text-xs text-red-700">{erreurs.prix}</span>}
            {commission !== null && (
              <span className="mt-1 block text-sm font-medium text-navy-900">
                {t("offres.transporteur.commissionEstimee", { montant: formatPrix(commission, devise, i18n.language), taux: formatNombre(taux!) })}
              </span>
            )}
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
          <p role="status" className={dejaPris ? "rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900" : "sr-only"}>
            {dejaPris && t("offres.transporteur.dejaPris", { date: formatJourCourt(date, i18n.language) })}
          </p>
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
