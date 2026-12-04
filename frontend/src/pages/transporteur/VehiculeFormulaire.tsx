import { useEffect, useState, type FormEvent } from "react";
import { messageErreur } from "../../api/client";
import { flotteApi, type VehiculeData } from "../../api/flotte";
import { bouton, inputClass, MessageErreur } from "../../components/ui";
import type { TypeVehicule, Vehicule } from "../../types";

interface Props {
  initial?: Vehicule;
  libelleBouton: string;
  onSubmit: (data: VehiculeData) => Promise<void>;
}

/** Formulaire commun à l'ajout et à la modification d'un véhicule. */
export function VehiculeFormulaire({ initial, libelleBouton, onSubmit }: Props) {
  const [types, setTypes] = useState<TypeVehicule[]>([]);
  const [form, setForm] = useState({
    typeVehiculeId: initial ? String(initial.type.id) : "",
    immatriculation: initial?.immatriculation ?? "",
    marque: initial?.marque ?? "",
    modele: initial?.modele ?? "",
    annee: initial?.annee ? String(initial.annee) : "",
    capaciteTonnes: initial ? String(initial.capaciteTonnes) : "",
    volumeM3: initial?.volumeM3 ? String(initial.volumeM3) : "",
  });
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    flotteApi.typesActifs().then((liste) => {
      // Si le type actuel a été désactivé par l'admin, on le garde dans la liste pour l'affichage
      if (initial && !liste.some((t) => t.id === initial.type.id)) liste = [...liste, initial.type];
      setTypes(liste);
    }).catch((err) => setErreur(messageErreur(err)));
  }, [initial]);

  const maj = (champ: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [champ]: e.target.value });

  async function envoyer(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    try {
      await onSubmit({
        typeVehiculeId: Number(form.typeVehiculeId),
        immatriculation: form.immatriculation,
        marque: form.marque,
        modele: form.modele,
        annee: form.annee ? Number(form.annee) : null,
        capaciteTonnes: Number(form.capaciteTonnes.replace(",", ".")),
        volumeM3: form.volumeM3 ? Number(form.volumeM3.replace(",", ".")) : null,
      });
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  const label = "mb-1 block text-sm font-medium";

  return (
    <form onSubmit={envoyer} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label}>Type de véhicule *</label>
          <select required className={inputClass} value={form.typeVehiculeId} onChange={maj("typeVehiculeId")}>
            <option value="">Choisir…</option>
            {types.map((t) => (
              <option key={t.id} value={t.id}>{t.libelle}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>Immatriculation *</label>
          <input required minLength={4} maxLength={20} placeholder="123 TU 4567" className={inputClass}
                 value={form.immatriculation} onChange={maj("immatriculation")} />
        </div>
        <div>
          <label className={label}>Marque</label>
          <input maxLength={60} placeholder="Mercedes, Iveco, Isuzu…" className={inputClass}
                 value={form.marque} onChange={maj("marque")} />
        </div>
        <div>
          <label className={label}>Modèle</label>
          <input maxLength={60} className={inputClass} value={form.modele} onChange={maj("modele")} />
        </div>
        <div>
          <label className={label}>Année</label>
          <input type="number" min={1970} max={2100} className={inputClass}
                 value={form.annee} onChange={maj("annee")} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>Capacité (t) *</label>
            <input required inputMode="decimal" placeholder="ex. 19" className={inputClass}
                   value={form.capaciteTonnes} onChange={maj("capaciteTonnes")} />
          </div>
          <div>
            <label className={label}>Volume (m³)</label>
            <input inputMode="decimal" placeholder="ex. 45" className={inputClass}
                   value={form.volumeM3} onChange={maj("volumeM3")} />
          </div>
        </div>
      </div>

      {erreur && <MessageErreur>{erreur}</MessageErreur>}

      <div className="flex justify-end">
        <button type="submit" disabled={envoi} className={bouton}>
          {envoi ? "Enregistrement…" : libelleBouton}
        </button>
      </div>
    </form>
  );
}
