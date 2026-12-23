import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LoaderCircle, Route } from "lucide-react";
import { annoncesApi, type AnnonceData } from "../../api/annonces";
import { garderAnnonce } from "../../api/annonceEnAttente";
import { useAuth } from "../../auth/AuthContext";
import { adresseDuPoint, calculerItineraire, memeLieu, type Adresse, type Itineraire } from "../../api/carte";
import { erreursChamps, messageErreur } from "../../api/client";
import { useErreursChamps } from "../../utils/useErreursChamps";
import { useLibelle, useReferentiel } from "../../api/referentiel";
import { CarteTrajet } from "../../components/annonce/CarteTrajet";
import { ChampAdresse } from "../../components/annonce/ChampAdresse";
import { Choix, ChoixMultiple, Etiquette, Interrupteur, Section } from "../../components/annonce/champs";
import { formatDistance, formatDuree } from "../../components/annonce/affichage";
import { iconeActivite, TuileChoix } from "../../components/auth/AuthUI";
import { bouton, inputClass, MessageErreur } from "../../components/ui";
import { ACTIVITES, LISTES, type Activite, type ValeurListe } from "../../types";

// ---------- Dates ----------

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function dansNJours(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return iso(d);
}
/** Samedi qui vient (aujourd'hui si on est samedi ou dimanche). */
function ceWeekEnd() {
  const jour = new Date().getDay(); // 0 = dimanche, 6 = samedi
  return dansNJours(jour === 0 || jour === 6 ? 0 : 6 - jour);
}
const CRENEAUX = ["06:00", "08:00", "10:00", "14:00", "18:00"];

/** Formulaire de demande. En accès public, un visiteur le remplit puis crée son compte : la demande est publiée ensuite. */
export default function NouvelleAnnonce() {
  const { t, i18n } = useTranslation();
  const { utilisateur } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { pays, categories } = useReferentiel();
  const { libelle } = useLibelle();

  const activite = (ACTIVITES as string[]).includes(params.get("service") ?? "") ? (params.get("service") as Activite) : null;
  const choisirService = (a: Activite | null) => { setCategorieIds([]); setParams(a ? { service: a } : {}); };

  // ---------- Champs communs ----------
  const [depart, setDepart] = useState<Adresse | null>(null);
  const [arrivee, setArrivee] = useState<Adresse | null>(null);
  const [itineraire, setItineraire] = useState<Itineraire | null>(null);
  const [calcul, setCalcul] = useState(false);
  const [date, setDate] = useState(dansNJours(1));
  const [heure, setHeure] = useState("");
  const [categorieIds, setCategorieIds] = useState<string[]>([]);
  const [commentaire, setCommentaire] = useState("");

  // ---------- Fret ----------
  const [nature, setNature] = useState<ValeurListe<"nature">>("COLIS_PALETTES");
  const [conditionnement, setConditionnement] = useState<ValeurListe<"conditionnement"> | null>(null);
  const [poids, setPoids] = useState("");
  const [unitePoids, setUnitePoids] = useState<"kg" | "t">("kg");
  const [volume, setVolume] = useState("");
  const [quantite, setQuantite] = useState("");
  const [optionsFret, setOptionsFret] = useState<ValeurListe<"optionMarchandise">[]>([]);

  // ---------- Déménagement ----------
  const [biens, setBiens] = useState<ValeurListe<"biens"> | null>(null);
  const [etageDepart, setEtageDepart] = useState("0");
  const [ascenseurDepart, setAscenseurDepart] = useState(false);
  const [etageArrivee, setEtageArrivee] = useState("0");
  const [ascenseurArrivee, setAscenseurArrivee] = useState(false);
  const [optionsDem, setOptionsDem] = useState<ValeurListe<"optionDemenagement">[]>([]);
  const [contenu, setContenu] = useState<ValeurListe<"contenu">[]>([]);

  // ---------- Remorquage ----------
  const [serviceRem, setServiceRem] = useState<ValeurListe<"serviceRemorquage">>("REMORQUAGE");
  const [vehiculeRem, setVehiculeRem] = useState<ValeurListe<"vehiculeRemorque"> | null>(null);
  const [contraintes, setContraintes] = useState<ValeurListe<"contrainte">[]>([]);
  const [passagers, setPassagers] = useState("0");

  // ---------- Bus ----------
  const [places, setPlaces] = useState("");
  const [nbBus, setNbBus] = useState("1");
  const [voyage, setVoyage] = useState<ValeurListe<"voyage"> | null>(null);
  const [allerRetour, setAllerRetour] = useState(false);
  const [dateRetour, setDateRetour] = useState("");
  const [heureRetour, setHeureRetour] = useState("");
  const [optionsBus, setOptionsBus] = useState<ValeurListe<"optionBus">[]>([]);

  const [erreur, setErreur] = useState<string | null>(null);
  const [erreurCarte, setErreurCarte] = useState<string | null>(null);
  const { erreurs, lire, signaler } = useErreursChamps();
  const [envoi, setEnvoi] = useState(false);

  const surPlace = activite === "REMORQUAGE" && serviceRem === "DEPANNAGE_SUR_PLACE";
  const codesPays = useMemo(() => pays.map((p) => p.code), [pays]);
  const categoriesService = categories.filter((c) => c.activite === activite);

  const identiques = !surPlace && !!depart && !!arrivee && memeLieu(depart, arrivee);

  // Itinéraire par la route dès que les deux points sont connus
  useEffect(() => {
    setItineraire(null);
    setErreurCarte(null);
    if (!depart || !arrivee || surPlace || memeLieu(depart, arrivee)) return;
    const controle = new AbortController();
    setCalcul(true);
    calculerItineraire(depart, arrivee, controle.signal)
      .then(setItineraire)
      .catch(() => setItineraire(null))
      .finally(() => setCalcul(false));
    return () => controle.abort();
  }, [depart, arrivee, surPlace]);

  /** Un clic sur la carte place le départ, puis l'arrivée. */
  async function clicCarte(p: { lat: number; lng: number }) {
    if (depart && (arrivee || surPlace)) return;
    setErreurCarte(null);
    let a: Adresse | null;
    try {
      a = await adresseDuPoint(p.lat, p.lng, i18n.language);
    } catch {
      return setErreurCarte(t("annonces.adresse.pointIndisponible"));
    }
    if (!a) return setErreurCarte(t("annonces.adresse.pointInconnu"));
    if (!codesPays.includes(a.pays)) return setErreurCarte(t("annonces.adresse.horsZone"));
    if (!depart) setDepart(a);
    else setArrivee(a);
  }

  if (!activite) {
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold text-navy-900">{t("annonces.nouvelle.question")}</h1>
        <p className="mb-6 text-slate-500">{t("annonces.nouvelle.choisirService")}</p>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {ACTIVITES.map((a) => (
            <TuileChoix key={a} icone={iconeActivite[a]} titre={t(`annonces.services.${a}`)} sousTitre={t(`activitesAide.${a}`)}
                        choisi={false} onClick={() => choisirService(a)} />
          ))}
        </div>
      </div>
    );
  }

  function details(notees: Record<string, string>): Pick<AnnonceData, "marchandise" | "demenagement" | "remorquage" | "bus"> | string {
    switch (activite) {
      case "MARCHANDISE": {
        if (!conditionnement) return t("annonces.erreurs.conditionnement");
        const tonnes = unitePoids === "t";
        const p = lire(notees, "poidsKg", `${t("annonces.form.poids")} (${unitePoids})`, poids,
          tonnes ? { min: 0.001, max: 60 } : { min: 1, max: 60000 });
        if (p == null && !notees.poidsKg) return t("annonces.erreurs.poids");
        return {
          marchandise: {
            nature, conditionnement, poidsKg: Math.round((p ?? 0) * (tonnes ? 1000 : 1)),
            volumeM3: lire(notees, "volumeM3", t("annonces.form.volume"), volume, { min: 0.1, max: 200 }),
            quantite: lire(notees, "quantite", t("annonces.form.quantite"), quantite, { min: 1, max: 10000, entier: true }),
            options: optionsFret,
          },
        };
      }
      case "DEMENAGEMENT":
        if (!biens) return t("annonces.erreurs.biens");
        return {
          demenagement: {
            biens, etageDepart: Number(etageDepart) || 0, ascenseurDepart,
            etageArrivee: Number(etageArrivee) || 0, ascenseurArrivee,
            volumeM3: lire(notees, "volumeM3", t("annonces.form.volumeEstime"), volume, { min: 1, max: 200 }), contenu, options: optionsDem,
          },
        };
      case "REMORQUAGE":
        if (!vehiculeRem) return t("annonces.erreurs.vehiculeRemorque");
        return { remorquage: { service: serviceRem, vehicule: vehiculeRem, contraintes, passagers: Number(passagers) || 0 } };
      case "BUS": {
        const p = Number(places);
        if (!p) return t("annonces.erreurs.places");
        if (!voyage) return t("annonces.erreurs.voyage");
        return { bus: { nbPlaces: p, nbBus: Number(nbBus) || 1, voyage, allerRetour, options: optionsBus } };
      }
    }
    return "";
  }

  async function publier(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    if (!depart) return setErreur(t("annonces.erreurs.depart"));
    if (!surPlace && !arrivee) return setErreur(t("annonces.erreurs.arrivee"));
    if (identiques) return setErreur(t("erreursApi.LIEUX_IDENTIQUES"));
    const notees: Record<string, string> = {};
    const d = details(notees);
    signaler(notees);
    if (typeof d === "string") return setErreur(d);
    if (Object.keys(notees).length) return;
    if (utilisateur && utilisateur.role !== "CLIENT") return setErreur(t("annonces.nouvelle.reserveClients"));
    const data: AnnonceData = {
        activite: activite!,
        date,
        heure: heure || null,
        dateRetour: allerRetour ? dateRetour || null : null,
        heureRetour: allerRetour ? heureRetour || null : null,
        depart: { adresse: [depart.libelle, depart.detail].filter(Boolean).join(", "), pays: depart.pays, lat: depart.lat, lng: depart.lng },
        arrivee: surPlace || !arrivee ? null
          : { adresse: [arrivee.libelle, arrivee.detail].filter(Boolean).join(", "), pays: arrivee.pays, lat: arrivee.lat, lng: arrivee.lng },
        categorieIds: categorieIds.map(Number),
        distanceKm: itineraire?.distanceKm ?? null,
        dureeMin: itineraire?.dureeMin ?? null,
        commentaire,
        ...d,
    };
    // Visiteur : la demande attend la création du compte, puis part automatiquement
    if (!utilisateur) {
      garderAnnonce(data);
      navigate("/inscription/client?suite=annonce");
      return;
    }
    setEnvoi(true);
    try {
      const annonce = await annoncesApi.publier(data);
      navigate(`/client/annonces/${annonce.id}`, { state: { publiee: true } });
    } catch (err) {
      signaler(erreursChamps(err));
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  const raccourcis: [string, string][] = [
    [t("annonces.dates.aujourdhui"), dansNJours(0)],
    [t("annonces.dates.demain"), dansNJours(1)],
    [t("annonces.dates.apresDemain"), dansNJours(2)],
    [t("annonces.dates.weekEnd"), ceWeekEnd()],
  ];
  const Icone = iconeActivite[activite];
  const liste = (l: keyof typeof LISTES) => (v: string) => t(`annonces.listes.${l}.${v}`);

  return (
    <form onSubmit={publier} className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Icone size={22} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-navy-900 sm:text-2xl">{t(`annonces.services.${activite}`)}</h1>
          <button type="button" onClick={() => choisirService(null)} className="text-sm text-navy-700 hover:underline">
            {t("annonces.nouvelle.changerService")}
          </button>
        </div>
      </div>

      {/* Remorquage : le type d'intervention décide s'il y a un lieu d'arrivée */}
      {activite === "REMORQUAGE" && (
        <Section titre={t("annonces.form.serviceRemorquage")}>
          <Choix valeurs={LISTES.serviceRemorquage} valeur={serviceRem} onChange={setServiceRem} libelle={liste("serviceRemorquage")} />
        </Section>
      )}

      <Section titre={t("annonces.form.ou")}>
        <div className={`grid gap-4 ${surPlace ? "" : "sm:grid-cols-2"}`}>
          <ChampAdresse label={t(`annonces.lieux.${activite}.depart`)} lettre="A" valeur={depart} onChange={setDepart}
                        pays={codesPays} maPosition={activite === "REMORQUAGE"} requis />
          {!surPlace && (
            <ChampAdresse label={t(`annonces.lieux.${activite}.arrivee`)} lettre="B" valeur={arrivee} onChange={setArrivee}
                          pays={codesPays} requis />
          )}
        </div>
        <CarteTrajet depart={depart} arrivee={surPlace ? null : arrivee} trace={itineraire?.trace} onClic={clicCarte}
                     recherche={false} className="h-64 sm:h-80" />
        {(erreurCarte || identiques) && (
          <p role="alert" className="text-sm text-red-700">{erreurCarte ?? t("erreursApi.LIEUX_IDENTIQUES")}</p>
        )}
        {!surPlace && depart && arrivee && !identiques && (
          <p className="flex items-center gap-2 text-sm text-slate-600" aria-live="polite">
            {calcul
              ? <><LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> {t("annonces.form.calcul")}</>
              : itineraire
                ? <><Route size={16} aria-hidden="true" /> <strong className="text-navy-900">{formatDistance(itineraire.distanceKm, i18n.language)}</strong> · {formatDuree(itineraire.dureeMin)} {t("annonces.form.parLaRoute")}</>
                : t("annonces.form.itineraireIndisponible")}
          </p>
        )}
        {!depart && <p className="text-xs text-slate-500">{t("annonces.form.aideCarte")}</p>}
      </Section>

      <Section titre={t("annonces.form.quand")}>
        <div className="flex flex-wrap gap-2">
          {raccourcis.map(([nom, valeur]) => (
            <button key={nom} type="button" onClick={() => setDate(valeur)} aria-pressed={date === valeur}
                    className={`rounded-full border px-3.5 py-2 text-sm transition ${
                      date === valeur ? "border-brand-500 bg-brand-50 font-medium text-brand-700" : "border-slate-300 bg-white text-slate-700 hover:border-navy-400"
                    }`}>
              {nom}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block min-w-0">
            <span className="mb-1 block text-sm font-medium">{t("annonces.form.date")} *</span>
            <input type="date" required min={dansNJours(0)} max={dansNJours(90)} className={inputClass}
                   value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="block min-w-0">
            <span className="mb-1 block text-sm font-medium">
              {t(activite === "BUS" ? "annonces.form.heureDepart" : "annonces.form.heure")}{activite === "BUS" && " *"}
            </span>
            <input type="time" required={activite === "BUS"} className={inputClass} value={heure} onChange={(e) => setHeure(e.target.value)} />
          </label>
        </div>
        {activite === "BUS" && (
          <Choix valeurs={CRENEAUX} valeur={heure || null} onChange={setHeure} libelle={(c) => c} label={t("annonces.form.heureDepart")} />
        )}
      </Section>

      {/* ---------- Détails propres au service ---------- */}
      <Section titre={t("annonces.form.quoi")}>
        {activite === "MARCHANDISE" && (
          <>
            <Champ label={t("annonces.form.nature")} requis>
              <select className={inputClass} value={nature} onChange={(e) => setNature(e.target.value as typeof nature)}>
                {LISTES.nature.map((n) => <option key={n} value={n}>{t(`annonces.listes.nature.${n}`)}</option>)}
              </select>
            </Champ>
            <Etiquette texte={t("annonces.form.conditionnement")} requis>
              <Choix valeurs={LISTES.conditionnement} valeur={conditionnement} onChange={setConditionnement} libelle={liste("conditionnement")} />
            </Etiquette>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Champ label={t("annonces.form.poids")} requis erreur={erreurs.poidsKg}>
                <div className="flex">
                  <input required inputMode="decimal" aria-invalid={!!erreurs.poidsKg} className={`${inputClass} rounded-e-none`} value={poids}
                         placeholder={unitePoids === "kg" ? "800" : "2,5"} onChange={(e) => setPoids(e.target.value)} />
                  <select aria-label={t("annonces.form.unite")} value={unitePoids} onChange={(e) => setUnitePoids(e.target.value as "kg" | "t")}
                          className="rounded-e-lg border border-s-0 border-slate-300 bg-slate-50 px-2 text-sm">
                    <option value="kg">kg</option>
                    <option value="t">t</option>
                  </select>
                </div>
              </Champ>
              <Champ label={t("annonces.form.volume")} erreur={erreurs.volumeM3}>
                <input aria-invalid={!!erreurs.volumeM3} inputMode="decimal" className={inputClass} value={volume} placeholder="12" onChange={(e) => setVolume(e.target.value)} />
              </Champ>
              <Champ label={t("annonces.form.quantite")} erreur={erreurs.quantite}>
                <input aria-invalid={!!erreurs.quantite} inputMode="numeric" className={inputClass} value={quantite} placeholder="4" onChange={(e) => setQuantite(e.target.value)} />
              </Champ>
            </div>
            {choixVehicule()}
            <Etiquette texte={t("annonces.form.options")}>
              <ChoixMultiple valeurs={LISTES.optionMarchandise} valeur={optionsFret} onChange={setOptionsFret} libelle={liste("optionMarchandise")} />
            </Etiquette>
          </>
        )}

        {activite === "DEMENAGEMENT" && (
          <>
            <Etiquette texte={t("annonces.form.biens")} requis>
              <Choix valeurs={LISTES.biens} valeur={biens} onChange={setBiens} libelle={liste("biens")} />
            </Etiquette>
            <div className="grid gap-3 sm:grid-cols-2">
              {blocEtage(t("annonces.recap.auDepart"), etageDepart, setEtageDepart, ascenseurDepart, setAscenseurDepart)}
              {blocEtage(t("annonces.recap.aLArrivee"), etageArrivee, setEtageArrivee, ascenseurArrivee, setAscenseurArrivee)}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Champ label={t("annonces.form.volumeEstime")} erreur={erreurs.volumeM3}>
                <input aria-invalid={!!erreurs.volumeM3} inputMode="decimal" className={inputClass} value={volume} placeholder="20" onChange={(e) => setVolume(e.target.value)} />
              </Champ>
            </div>
            <Etiquette texte={t("annonces.form.contenu")}>
              <ChoixMultiple valeurs={LISTES.contenu} valeur={contenu} onChange={setContenu} libelle={liste("contenu")} />
            </Etiquette>
            {choixVehicule(true)}
            <Etiquette texte={t("annonces.form.options")}>
              <ChoixMultiple valeurs={LISTES.optionDemenagement} valeur={optionsDem} onChange={setOptionsDem} libelle={liste("optionDemenagement")} />
            </Etiquette>
          </>
        )}

        {activite === "REMORQUAGE" && (
          <>
            <Etiquette texte={t("annonces.form.vehiculeRemorque")} requis>
              <Choix valeurs={LISTES.vehiculeRemorque} valeur={vehiculeRem} onChange={setVehiculeRem} libelle={liste("vehiculeRemorque")} />
            </Etiquette>
            <Etiquette texte={t("annonces.form.contraintes")}>
              <ChoixMultiple valeurs={LISTES.contrainte} valeur={contraintes} onChange={setContraintes} libelle={liste("contrainte")} />
            </Etiquette>
            <div className="grid grid-cols-2 gap-3">
              <Champ label={t("annonces.form.passagersRemorquage")} erreur={erreurs.passagers}>
                <input type="number" min={0} max={8} inputMode="numeric" className={inputClass} value={passagers}
                       onChange={(e) => setPassagers(e.target.value)} />
              </Champ>
            </div>
            {choixVehicule()}
          </>
        )}

        {activite === "BUS" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Champ label={t("annonces.form.nbPlaces")} requis erreur={erreurs.nbPlaces}>
                <input required type="number" min={1} max={500} inputMode="numeric" className={inputClass} value={places}
                       placeholder="45" onChange={(e) => setPlaces(e.target.value)} />
              </Champ>
              <Champ label={t("annonces.form.nbBus")} requis erreur={erreurs.nbBus}>
                <input required type="number" min={1} max={20} inputMode="numeric" className={inputClass} value={nbBus}
                       onChange={(e) => setNbBus(e.target.value)} />
              </Champ>
            </div>
            <Etiquette texte={t("annonces.form.voyage")} requis>
              <Choix valeurs={LISTES.voyage} valeur={voyage} onChange={setVoyage} libelle={liste("voyage")} />
            </Etiquette>
            {choixVehicule()}
            <Interrupteur label={t("annonces.form.allerRetour")} valeur={allerRetour} onChange={setAllerRetour} />
            {allerRetour && (
              <div className="grid grid-cols-2 gap-3">
                <Champ label={t("annonces.form.dateRetour")} requis>
                  <input type="date" required min={date} className={inputClass} value={dateRetour} onChange={(e) => setDateRetour(e.target.value)} />
                </Champ>
                <Champ label={t("annonces.form.heureRetour")} requis>
                  <input type="time" required className={inputClass} value={heureRetour} onChange={(e) => setHeureRetour(e.target.value)} />
                </Champ>
              </div>
            )}
            <Etiquette texte={t("annonces.form.options")}>
              <ChoixMultiple valeurs={LISTES.optionBus} valeur={optionsBus} onChange={setOptionsBus} libelle={liste("optionBus")} />
            </Etiquette>
          </>
        )}

        <Champ label={t("annonces.form.commentaire")} erreur={erreurs.commentaire}>
          <textarea rows={3} maxLength={1000} className={inputClass} value={commentaire}
                    placeholder={t(`annonces.form.commentairePh.${activite}`)} onChange={(e) => setCommentaire(e.target.value)} />
        </Champ>
      </Section>

      {erreur && <MessageErreur>{erreur}</MessageErreur>}

      <div className="sticky bottom-0 -mx-4 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        <div className="flex items-center justify-between gap-3">
          <Link to={utilisateur ? "/client/annonces" : "/"} className="text-sm text-slate-500 hover:underline">{t("annonces.nouvelle.annuler")}</Link>
          <button type="submit" disabled={envoi} className={`${bouton} min-w-40`}>
            {envoi ? t("annonces.nouvelle.publication") : t(utilisateur ? "annonces.nouvelle.publier" : "annonces.nouvelle.continuer")}
          </button>
        </div>
      </div>
    </form>
  );

  /** Types de véhicule souhaités : seuls les transporteurs qui en ont un seront prévenus (aucun choix = tous). */
  function choixVehicule(recommande?: boolean) {
    if (categoriesService.length === 0) return null;
    return (
      <Etiquette texte={t(recommande ? "annonces.form.vehiculeRecommande" : "annonces.form.vehiculeSouhaite")}>
        <p className="-mt-1 mb-2 text-xs text-slate-500">{t("annonces.form.vehiculeAide")}</p>
        <ChoixMultiple valeurs={categoriesService.map((c) => String(c.id))} valeur={categorieIds} onChange={setCategorieIds}
                       libelle={(id) => libelle(categoriesService.find((c) => String(c.id) === id)!)} />
      </Etiquette>
    );
  }

  function blocEtage(titre: string, etage: string, onEtage: (v: string) => void,
                     ascenseur: boolean, onAscenseur: (v: boolean) => void) {
    return (
      <fieldset key={titre} className="space-y-2 rounded-lg bg-slate-50 p-3">
        <legend className="sr-only">{titre}</legend>
        <p className="text-sm font-medium text-navy-900">{titre}</p>
        <label className="flex items-center justify-between gap-3 text-sm text-slate-700">
          {t("annonces.form.etage")}
          <input type="number" min={0} max={60} inputMode="numeric" className={`${inputClass} w-24`} value={etage}
                 onChange={(e) => onEtage(e.target.value)} />
        </label>
        <Interrupteur label={t("annonces.form.ascenseur")} valeur={ascenseur} onChange={onAscenseur} />
      </fieldset>
    );
  }
}

function Champ({ label, requis, erreur, children }: { label: string; requis?: boolean; erreur?: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm font-medium">{label}{requis && " *"}</span>
      {children}
      {erreur && <span role="alert" className="mt-1 block text-xs text-red-700">{erreur}</span>}
    </label>
  );
}
