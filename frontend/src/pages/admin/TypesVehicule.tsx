import { useEffect, useState, type FormEvent } from "react";
import { messageErreur } from "../../api/client";
import { adminFlotteApi } from "../../api/flotte";
import { Badge, bouton, boutonSecondaire, carte, inputClass, MessageErreur } from "../../components/ui";
import type { TypeVehicule } from "../../types";

export default function TypesVehicule() {
  const [types, setTypes] = useState<TypeVehicule[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [libelle, setLibelle] = useState("");
  const [description, setDescription] = useState("");
  const [edition, setEdition] = useState<TypeVehicule | null>(null);

  useEffect(() => {
    adminFlotteApi.tousTypes().then(setTypes).catch((err) => setErreur(messageErreur(err)));
  }, []);

  function remplacer(t: TypeVehicule) {
    setTypes((liste) =>
      liste.map((x) => (x.id === t.id ? t : x)).sort((a, b) => a.libelle.localeCompare(b.libelle, "fr")));
  }

  async function action(fn: () => Promise<unknown>) {
    setErreur(null);
    try {
      await fn();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  function ajouter(e: FormEvent) {
    e.preventDefault();
    action(async () => {
      const t = await adminFlotteApi.creerType({ libelle, description });
      setTypes((liste) => [...liste, t].sort((a, b) => a.libelle.localeCompare(b.libelle, "fr")));
      setLibelle("");
      setDescription("");
    });
  }

  function enregistrerEdition(e: FormEvent) {
    e.preventDefault();
    if (!edition) return;
    action(async () => {
      remplacer(await adminFlotteApi.modifierType(edition.id, {
        libelle: edition.libelle, description: edition.description ?? "",
      }));
      setEdition(null);
    });
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-navy-900">Types de véhicule</h1>
      <p className="mb-6 text-slate-500">
        Catégories proposées aux transporteurs. Un type désactivé n'est plus proposé, mais les véhicules existants le gardent.
      </p>

      {erreur && <div className="mb-4"><MessageErreur>{erreur}</MessageErreur></div>}

      <form onSubmit={ajouter} className={`${carte} mb-6 flex flex-wrap items-end gap-3 p-4`}>
        <div className="min-w-48 flex-1">
          <label className="mb-1 block text-sm font-medium">Nouveau type *</label>
          <input required maxLength={80} placeholder="ex. Plateau surbaissé" className={inputClass}
                 value={libelle} onChange={(e) => setLibelle(e.target.value)} />
        </div>
        <div className="min-w-64 flex-[2]">
          <label className="mb-1 block text-sm font-medium">Description</label>
          <input maxLength={255} className={inputClass} value={description}
                 onChange={(e) => setDescription(e.target.value)} />
        </div>
        <button type="submit" className={bouton}>Ajouter</button>
      </form>

      <div className={`${carte} divide-y divide-slate-100`}>
        {types.map((t) =>
          edition?.id === t.id ? (
            <form key={t.id} onSubmit={enregistrerEdition} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <input required maxLength={80} className={`${inputClass} max-w-56`} value={edition.libelle}
                     onChange={(e) => setEdition({ ...edition, libelle: e.target.value })} />
              <input maxLength={255} className={`${inputClass} flex-1`} value={edition.description ?? ""}
                     onChange={(e) => setEdition({ ...edition, description: e.target.value })} />
              <button type="submit" className={bouton}>Enregistrer</button>
              <button type="button" className={boutonSecondaire} onClick={() => setEdition(null)}>Annuler</button>
            </form>
          ) : (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-navy-900">{t.libelle}</span>
                  {t.actif ? <Badge couleur="vert">Actif</Badge> : <Badge couleur="gris">Désactivé</Badge>}
                </div>
                {t.description && <p className="text-sm text-slate-500">{t.description}</p>}
              </div>
              <div className="flex gap-2">
                <button className={boutonSecondaire} onClick={() => setEdition(t)}>Modifier</button>
                <button className={boutonSecondaire}
                        onClick={() => action(async () => remplacer(await adminFlotteApi.modifierType(t.id, {
                          libelle: t.libelle, description: t.description ?? "", actif: !t.actif,
                        })))}>
                  {t.actif ? "Désactiver" : "Réactiver"}
                </button>
              </div>
            </div>
          ),
        )}
      </div>
    </>
  );
}
