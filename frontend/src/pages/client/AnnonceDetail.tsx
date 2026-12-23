import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useParams } from "react-router-dom";
import { BadgeCheck, CalendarDays, Hourglass, Phone, ShieldAlert, Truck } from "lucide-react";
import { annoncesApi } from "../../api/annonces";
import { messageErreur } from "../../api/client";
import { useLibelle } from "../../api/referentiel";
import { BadgeStatutAnnonce, DetailsService, formatJour, formatPrix, Trajet } from "../../components/annonce/affichage";
import { CarteTrajet } from "../../components/annonce/CarteTrajet";
import { iconeActivite } from "../../components/auth/AuthUI";
import { Badge, bouton, boutonDanger, boutonSecondaire, carte, MessageErreur, MessageSucces } from "../../components/ui";
import { drapeau, type Annonce, type Offre, type StatutAnnonce } from "../../types";

const ETAPES: StatutAnnonce[] = ["CONFIRMEE", "EN_COURS", "LIVREE", "CLOTUREE"];

export default function AnnonceDetail() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const location = useLocation();
  const [annonce, setAnnonce] = useState<Annonce | null>(null);
  const [offres, setOffres] = useState<Offre[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(
    (location.state as { publiee?: boolean } | null)?.publiee ? t("annonces.detail.publiee") : null);
  const [aConfirmer, setAConfirmer] = useState<number | null>(null);
  const [annulation, setAnnulation] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    try {
      const a = await annoncesApi.detail(Number(id));
      setAnnonce(a);
      setOffres(await annoncesApi.offres(a.id));
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }, [id]);

  useEffect(() => { void charger(); }, [charger]);

  async function action(f: () => Promise<unknown>, message: string) {
    setEnvoi(true);
    setErreur(null);
    try {
      await f();
      setSucces(message);
      setAConfirmer(null);
      setAnnulation(false);
      await charger();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  if (!annonce) return erreur ? <MessageErreur>{erreur}</MessageErreur> : <p className="text-slate-500">{t("app.chargement")}</p>;

  const Icone = iconeActivite[annonce.activite];
  const surPlace = annonce.details.remorquage?.service === "DEPANNAGE_SUR_PLACE";
  const ouverte = annonce.statut === "PUBLIEE" || annonce.statut === "OFFRES_RECUES";
  const confirmee = ETAPES.includes(annonce.statut);
  const annulable = ouverte || annonce.statut === "CONFIRMEE";
  const retenue = offres.find((o) => o.statut === "ACCEPTEE");

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link to="/client/annonces" className="text-sm text-navy-700 hover:underline">← {t("annonces.mes.titre")}</Link>
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-700"><Icone size={22} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-navy-900 sm:text-2xl">{t(`annonces.services.${annonce.activite}`)}</h1>
          <p className="text-sm text-slate-500">{t("annonces.detail.reference", { id: annonce.id })}</p>
        </div>
        <BadgeStatutAnnonce statut={annonce.statut} />
      </div>

      {succes && <MessageSucces>{succes}</MessageSucces>}
      {erreur && <MessageErreur>{erreur}</MessageErreur>}
      {annonce.motifModeration && (
        <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <ShieldAlert size={20} className="shrink-0" aria-hidden="true" />
          <p>{t("annonces.detail.retiree", { motif: annonce.motifModeration })}</p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Offres, transporteur retenu et actions : en premier sur mobile */}
        <div className="space-y-4 lg:order-2 lg:col-span-2">
          {confirmee && annonce.contact && (
            <section className={`${carte} space-y-4 p-4 sm:p-5`}>
              <h2 className="flex items-center gap-2 font-semibold text-navy-900">
                <BadgeCheck size={20} className="text-green-600" aria-hidden="true" /> {t("offres.client.retenu")}
              </h2>
              <Suivi statut={annonce.statut} />
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="font-semibold text-navy-900">{annonce.contact.nom}</p>
                {annonce.contact.immatriculation && (
                  <p className="text-sm text-slate-500">{t("offres.client.immatriculation", { plaque: annonce.contact.immatriculation })}</p>
                )}
                {retenue && <p className="mt-1 text-sm text-slate-600">{formatPrix(retenue.prix, retenue.devise, i18n.language)} · {formatJour(retenue.date, i18n.language, retenue.heure)}</p>}
              </div>
              {annonce.contact.telephone && (
                <a href={`tel:${annonce.contact.telephone}`} className={`${bouton} flex w-full items-center justify-center gap-2`}>
                  <Phone size={18} aria-hidden="true" /> {annonce.contact.telephone}
                </a>
              )}
              {annonce.statut === "LIVREE" && (
                <button className={`${boutonSecondaire} w-full`} disabled={envoi}
                        onClick={() => action(() => annoncesApi.cloturer(annonce.id), t("offres.client.cloturee"))}>
                  {t("offres.client.cloturer")}
                </button>
              )}
            </section>
          )}

          {ouverte && (
            <section className={`${carte} p-4 sm:p-5`}>
              <h2 className="font-semibold text-navy-900">
                {t("annonces.detail.offres")}{offres.length > 0 && <span className="ms-2 text-slate-400">{offres.length}</span>}
              </h2>
              {offres.length === 0 ? (
                <div className="mt-3 flex gap-3 text-sm text-slate-600">
                  <Hourglass size={20} className="shrink-0 text-brand-500" aria-hidden="true" />
                  <p>{t("annonces.detail.attenteOffres")}</p>
                </div>
              ) : (
                <ul className="mt-3 space-y-3">
                  {offres.map((o, i) => (
                    <CarteOffre key={o.id} offre={o} moinsChere={i === 0 && offres.length > 1}
                                aConfirmer={aConfirmer === o.id} envoi={envoi}
                                onChoisir={() => setAConfirmer(o.id)} onAnnuler={() => setAConfirmer(null)}
                                onConfirmer={() => action(() => annoncesApi.accepter(o.id), t("offres.client.acceptee"))} />
                  ))}
                </ul>
              )}
            </section>
          )}

          {!ouverte && !confirmee && !annonce.motifModeration && (
            <p className={`${carte} p-4 text-sm text-slate-500`}>{t(`annonces.detail.etat.${annonce.statut}`, { defaultValue: "" })}</p>
          )}

          {annulable && (
            <div className={`${carte} p-4 sm:p-5`}>
              {!annulation ? (
                <button className={`${boutonSecondaire} w-full`} onClick={() => setAnnulation(true)}>{t("annonces.detail.annuler")}</button>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-slate-600">
                    {t(annonce.statut === "CONFIRMEE" ? "offres.client.confirmerAnnulationCourse" : "annonces.detail.confirmerAnnulation")}
                  </p>
                  <div className="flex gap-2">
                    <button className={`${boutonSecondaire} flex-1`} onClick={() => setAnnulation(false)}>{t("annonces.detail.garder")}</button>
                    <button className={`${boutonDanger} flex-1`} disabled={envoi}
                            onClick={() => action(() => annoncesApi.annuler(annonce.id), t("offres.client.annulee"))}>
                      {t("annonces.detail.oui")}
                    </button>
                  </div>
                </div>
              )}
            </div>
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

/** Une offre telle que le client la compare : prix, date, transporteur, véhicule, message. */
function CarteOffre({ offre: o, moinsChere, aConfirmer, envoi, onChoisir, onAnnuler, onConfirmer }: {
  offre: Offre; moinsChere: boolean; aConfirmer: boolean; envoi: boolean;
  onChoisir: () => void; onAnnuler: () => void; onConfirmer: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { libelle } = useLibelle();
  const depuis = new Date(o.transporteur.membreDepuis).toLocaleDateString(i18n.language, { month: "long", year: "numeric" });
  return (
    <li className={`rounded-xl border p-4 transition ${aConfirmer ? "border-brand-400 bg-brand-50/40" : "border-slate-200"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold text-navy-900">
            {o.transporteur.nom} <span title={o.transporteur.pays}>{drapeau(o.transporteur.pays)}</span>
          </p>
          <p className="text-xs text-slate-500">
            {[o.transporteur.ville, t("offres.client.membreDepuis", { date: depuis })].filter(Boolean).join(" · ")}
          </p>
          <p className="text-xs text-slate-500">{t("offres.client.courses", { count: o.transporteur.coursesRealisees })}</p>
        </div>
        <div className="shrink-0 text-end">
          <p className="text-xl font-bold text-navy-900">{formatPrix(o.prix, o.devise, i18n.language)}</p>
          {moinsChere && <Badge couleur="vert">{t("offres.client.moinsChere")}</Badge>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
        <span className="inline-flex items-center gap-1"><CalendarDays size={15} aria-hidden="true" /> {formatJour(o.date, i18n.language, o.heure)}</span>
        <span className="inline-flex items-center gap-1">
          <Truck size={15} aria-hidden="true" /> {libelle(o.vehicule.categorie)}{o.vehicule.annee ? ` · ${o.vehicule.annee}` : ""}
        </span>
      </div>
      {o.vehicule.equipements.length > 0 && (
        <p className="mt-1 text-xs text-slate-500">{o.vehicule.equipements.map((e) => t(`flotte.equipements.${e}`)).join(" · ")}</p>
      )}
      {o.message && <p className="mt-2 whitespace-pre-line rounded-lg bg-slate-50 p-2.5 text-sm text-slate-700">{o.message}</p>}
      {!aConfirmer ? (
        <button className={`${bouton} mt-3 w-full`} onClick={onChoisir}>{t("offres.client.choisir")}</button>
      ) : (
        <div className="mt-3 space-y-2">
          <p className="text-sm text-slate-700">{t("offres.client.confirmerChoix")}</p>
          <div className="flex gap-2">
            <button className={`${boutonSecondaire} flex-1`} onClick={onAnnuler}>{t("annonces.detail.garder")}</button>
            <button className={`${bouton} flex-1`} disabled={envoi} onClick={onConfirmer}>{t("offres.client.confirmer")}</button>
          </div>
        </div>
      )}
    </li>
  );
}

/** Avancement de la course confirmée. */
function Suivi({ statut }: { statut: StatutAnnonce }) {
  const { t } = useTranslation();
  const courant = ETAPES.indexOf(statut);
  return (
    <ol className="grid grid-cols-4 gap-1 text-center text-[11px]">
      {ETAPES.map((e, i) => (
        <li key={e} className="space-y-1">
          <span className={`block h-1.5 rounded-full ${i <= courant ? "bg-green-500" : "bg-slate-200"}`} />
          <span className={i <= courant ? "font-medium text-navy-900" : "text-slate-400"}>{t(`annonces.statuts.${e}`)}</span>
        </li>
      ))}
    </ol>
  );
}
