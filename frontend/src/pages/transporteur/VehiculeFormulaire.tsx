import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import { erreursChamps, messageErreur } from "../../api/client";
import { anneeVehiculeMax } from "../../utils/nombre";
import { useErreursChamps } from "../../utils/useErreursChamps";
import { dossierApi } from "../../api/dossier";
import { type VehiculeData } from "../../api/flotte";
import { useLibelle, useReferentiel } from "../../api/referentiel";
import { useAuth } from "../../auth/AuthContext";
import { iconeVehicule, TuileChoix } from "../../components/auth/AuthUI";
import { bouton, inputClass, MessageErreur } from "../../components/ui";
import { ACTIVITES, drapeau, EQUIPEMENTS, type Activite, type Equipement, type Vehicule } from "../../types";

/** Exemple de plaque par pays (le backend contrôle le format ; les autres pays ont un format libre). */
const EXEMPLES_PLAQUE: Record<string, string> = {
  TN: "123 TU 4567",
  FR: "AB-123-CD",
  IT: "AB 123 CD",
  ES: "1234 BCD",
  DE: "B-AB 1234",
  BE: "1-ABC-123",
};

interface Props {
  initial?: Vehicule;
  libelleBouton: string;
  onSubmit: (data: VehiculeData) => Promise<void>;
}

/** Formulaire commun à l'ajout et à la modification d'un véhicule : les champs s'adaptent à l'activité. */
export function VehiculeFormulaire({ initial, libelleBouton, onSubmit }: Props) {
  const { t } = useTranslation();
  const { utilisateur } = useAuth();
  const { pays, categories } = useReferentiel();
  const { nom, libelle, capacite } = useLibelle();

  const [activites, setActivites] = useState<Activite[] | null>(null);
  const [categorieId, setCategorieId] = useState<number | null>(initial?.categorie.id ?? null);
  const [form, setForm] = useState({
    pays: initial?.pays ?? utilisateur?.pays ?? "TN",
    immatriculation: initial?.immatriculation ?? "",
    marque: initial?.marque ?? "",
    modele: initial?.modele ?? "",
    annee: initial?.annee ? String(initial.annee) : "",
    capaciteTonnes: initial?.capaciteTonnes != null ? String(initial.capaciteTonnes) : "",
    volumeM3: initial?.volumeM3 != null ? String(initial.volumeM3) : "",
    nbPlaces: initial?.nbPlaces != null ? String(initial.nbPlaces) : "",
  });
  const [equipements, setEquipements] = useState<Equipement[]>(initial?.equipements ?? []);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const { erreurs, lire, signaler } = useErreursChamps();

  // Les catégories proposées sont celles des activités déclarées dans le profil
  useEffect(() => {
    dossierApi.dossier()
      .then((d) => setActivites(ACTIVITES.filter((a) => d.profil.activites.includes(a))))
      .catch((err) => setErreur(messageErreur(err)));
  }, []);

  // Un véhicule existant garde son activité affichée, même si elle a été retirée du profil depuis
  const activitesAffichees = useMemo(() => {
    const liste = activites ?? [];
    return initial && !liste.includes(initial.activite) ? [...liste, initial.activite] : liste;
  }, [activites, initial]);

  const categorie = categories.find((c) => c.id === categorieId) ?? initial?.categorie ?? null;
  const activite = categorie?.activite ?? null;

  function choisirCategorie(id: number) {
    const nouvelle = categories.find((c) => c.id === id);
    setCategorieId(id);
    setErreur(null);
    // On retire les équipements qui n'ont pas de sens pour la nouvelle activité
    if (nouvelle) setEquipements((liste) => liste.filter((e) => EQUIPEMENTS[nouvelle.activite].includes(e)));
  }

  const maj = (champ: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [champ]: e.target.value });

  async function envoyer(e: FormEvent) {
    e.preventDefault();
    if (!categorie || !activite) {
      setErreur(t("flotte.formulaire.choisirCategorie"));
      return;
    }
    const notees: Record<string, string> = {};
    const annee = lire(notees, "annee", t("flotte.formulaire.annee"), form.annee, { min: 1970, max: anneeVehiculeMax(), entier: true });
    const capaciteTonnes = activite === "BUS" ? null
      : lire(notees, "capaciteTonnes", t(activite === "REMORQUAGE" ? "flotte.formulaire.chargeRemorquable" : "flotte.formulaire.chargeUtile"),
        form.capaciteTonnes, { min: 0.1, max: 60 });
    const volumeM3 = activite === "MARCHANDISE" || activite === "DEMENAGEMENT"
      ? lire(notees, "volumeM3", t("flotte.formulaire.volume"), form.volumeM3, { min: 0.5, max: 200 }) : null;
    const nbPlaces = activite === "BUS"
      ? lire(notees, "nbPlaces", t("flotte.formulaire.places"), form.nbPlaces, { min: 4, max: 100, entier: true }) : null;
    signaler(notees);
    setErreur(null);
    if (Object.keys(notees).length) return;
    setEnvoi(true);
    try {
      await onSubmit({
        categorieId: categorie.id,
        pays: form.pays,
        immatriculation: form.immatriculation,
        marque: form.marque,
        modele: form.modele,
        annee,
        capaciteTonnes,
        volumeM3,
        nbPlaces,
        equipements,
      });
    } catch (err) {
      signaler(erreursChamps(err));
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  const exemple = EXEMPLES_PLAQUE[form.pays];

  return (
    <form onSubmit={envoyer} className="space-y-6">
      {/* 1. Type de véhicule, regroupé par activité */}
      <fieldset>
        <legend className="mb-1 text-sm font-semibold text-navy-900">{t("flotte.formulaire.categorie")} *</legend>
        <p className="mb-3 text-xs text-slate-500">{t("flotte.formulaire.categorieAide")}</p>
        {activites?.length === 0 && !initial && (
          <p className="text-sm text-slate-500">{t("flotte.formulaire.aucuneActivite")}</p>
        )}
        <div className="space-y-4">
          {activitesAffichees.map((a) => (
            <div key={a}>
              {activitesAffichees.length > 1 && (
                <p className="mb-2 text-sm font-medium text-slate-600">{t(`activites.${a}`)}</p>
              )}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {categories.filter((c) => c.activite === a).map((c) => (
                  <TuileChoix key={c.id} icone={iconeVehicule(c.icone)} titre={libelle(c)} sousTitre={capacite(c)}
                              choisi={categorie?.id === c.id} onClick={() => choisirCategorie(c.id)} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      {/* 2. Identification */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ label={`${t("flotte.formulaire.pays")} *`}>
          <select required className={inputClass} value={form.pays} onChange={maj("pays")}>
            {pays.map((p) => (
              <option key={p.code} value={p.code}>{drapeau(p.code)} {nom(p)}</option>
            ))}
          </select>
        </Champ>
        <Champ label={`${t("flotte.formulaire.immatriculation")} *`} erreur={erreurs.immatriculation}>
          <input required minLength={3} maxLength={20} autoCapitalize="characters" className={`${inputClass} uppercase placeholder:normal-case`}
                 placeholder={exemple ? t("flotte.formulaire.exemple", { exemple }) : undefined}
                 value={form.immatriculation} onChange={maj("immatriculation")} />
        </Champ>
        <Champ label={t("flotte.formulaire.marque")}>
          <input maxLength={60} placeholder={t("flotte.formulaire.marquePh")} className={inputClass}
                 value={form.marque} onChange={maj("marque")} />
        </Champ>
        <div className="grid grid-cols-2 gap-3">
          <Champ label={t("flotte.formulaire.modele")}>
            <input maxLength={60} className={inputClass} value={form.modele} onChange={maj("modele")} />
          </Champ>
          <Champ label={t("flotte.formulaire.annee")} erreur={erreurs.annee}>
            <input type="number" min={1970} max={anneeVehiculeMax()} inputMode="numeric" className={inputClass}
                   value={form.annee} onChange={maj("annee")} />
          </Champ>
        </div>
      </div>

      {/* 3. Capacité et équipements : uniquement quand l'activité est connue */}
      {activite && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {activite === "BUS" && (
              <Champ label={`${t("flotte.formulaire.places")} *`} erreur={erreurs.nbPlaces}>
                <input required type="number" min={4} max={100} inputMode="numeric" placeholder="49"
                       className={inputClass} value={form.nbPlaces} onChange={maj("nbPlaces")} />
              </Champ>
            )}
            {activite === "REMORQUAGE" && (
              <Champ label={`${t("flotte.formulaire.chargeRemorquable")} *`} erreur={erreurs.capaciteTonnes}>
                <input aria-invalid={!!erreurs.capaciteTonnes} required inputMode="decimal" placeholder="3,5" className={inputClass}
                       value={form.capaciteTonnes} onChange={maj("capaciteTonnes")} />
              </Champ>
            )}
            {(activite === "MARCHANDISE" || activite === "DEMENAGEMENT") && (
              <>
                <Champ label={`${t("flotte.formulaire.chargeUtile")}${activite === "MARCHANDISE" ? " *" : ""}`} erreur={erreurs.capaciteTonnes}>
                  <input aria-invalid={!!erreurs.capaciteTonnes} required={activite === "MARCHANDISE"} inputMode="decimal" placeholder="12"
                         className={inputClass} value={form.capaciteTonnes} onChange={maj("capaciteTonnes")} />
                </Champ>
                <Champ label={`${t("flotte.formulaire.volume")}${activite === "DEMENAGEMENT" ? " *" : ""}`} erreur={erreurs.volumeM3}>
                  <input aria-invalid={!!erreurs.volumeM3} required={activite === "DEMENAGEMENT"} inputMode="decimal" placeholder="20"
                         className={inputClass} value={form.volumeM3} onChange={maj("volumeM3")} />
                </Champ>
              </>
            )}
          </div>

          <fieldset>
            <legend className="mb-1 text-sm font-semibold text-navy-900">{t("flotte.formulaire.equipements")}</legend>
            <p className="mb-3 text-xs text-slate-500">{t("flotte.formulaire.equipementsAide")}</p>
            <div className="flex flex-wrap gap-2">
              {EQUIPEMENTS[activite].map((eq) => {
                const coche = equipements.includes(eq);
                return (
                  <button key={eq} type="button" aria-pressed={coche}
                          onClick={() => setEquipements(coche ? equipements.filter((x) => x !== eq) : [...equipements, eq])}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm transition ${
                            coche
                              ? "border-navy-900 bg-navy-900 font-medium text-white"
                              : "border-slate-300 bg-white text-slate-700 hover:border-navy-400"
                          }`}>
                    {coche && <Check size={14} strokeWidth={3} aria-hidden="true" />}
                    {t(`flotte.equipements.${eq}`)}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </>
      )}

      {erreur && <MessageErreur>{erreur}</MessageErreur>}

      <div className="flex flex-col items-end gap-2">
        {!categorie && <p id="raison-categorie" className="text-sm text-slate-500">{t("flotte.formulaire.raisonCategorie")}</p>}
        <button type="submit" aria-describedby={categorie ? undefined : "raison-categorie"} disabled={envoi || !categorie} className={`${bouton} w-full sm:w-auto`}>
          {envoi ? t("flotte.formulaire.enregistrement") : libelleBouton}
        </button>
      </div>
    </form>
  );
}

function Champ({ label, erreur, children }: { label: string; erreur?: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {erreur && <span role="alert" className="mt-1 block text-xs text-red-700">{erreur}</span>}
    </label>
  );
}
