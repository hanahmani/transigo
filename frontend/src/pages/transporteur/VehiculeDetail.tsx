import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { messageErreur } from "../../api/client";
import { flotteApi } from "../../api/flotte";
import {
  BadgeVehicule, boutonDanger, boutonSecondaire, carte, MessageErreur, MessageSucces,
} from "../../components/ui";
import type { Vehicule } from "../../types";
import { DocumentsVehicule } from "./DocumentsVehicule";
import { VehiculeFormulaire } from "./VehiculeFormulaire";

export default function VehiculeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const nouveau = (location.state as { nouveau?: boolean } | null)?.nouveau;

  const [vehicule, setVehicule] = useState<Vehicule | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);
  const [confirmerSuppression, setConfirmerSuppression] = useState(false);

  const charger = useCallback(() => {
    flotteApi.vehicule(Number(id)).then(setVehicule).catch((err) => setErreur(messageErreur(err)));
  }, [id]);

  useEffect(charger, [charger]);

  if (erreur && !vehicule) {
    return (
      <div className="space-y-4">
        <MessageErreur>{erreur}</MessageErreur>
        <Link to="/transporteur/vehicules" className="text-navy-700 hover:underline">← Retour à ma flotte</Link>
      </div>
    );
  }
  if (!vehicule) return <p className="text-slate-500">Chargement…</p>;

  async function basculerDisponibilite() {
    try {
      setVehicule(await flotteApi.disponibilite(vehicule!.id, !vehicule!.disponible));
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  async function supprimer() {
    try {
      await flotteApi.supprimer(vehicule!.id);
      navigate("/transporteur/vehicules", { replace: true });
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link to="/transporteur/vehicules" className="text-sm text-navy-700 hover:underline">← Ma flotte</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-navy-900">{vehicule.immatriculation}</h1>
              <BadgeVehicule etat={vehicule.etatConformite} />
            </div>
            <p className="text-slate-500">
              {vehicule.type.libelle} · {vehicule.capaciteTonnes} t
              {vehicule.volumeM3 ? ` · ${vehicule.volumeM3} m³` : ""}
              {vehicule.marque ? ` · ${vehicule.marque} ${vehicule.modele ?? ""}` : ""}
            </p>
          </div>
          <div className="flex gap-2">
            <button className={boutonSecondaire} onClick={basculerDisponibilite}>
              {vehicule.disponible ? "Marquer indisponible" : "Marquer disponible"}
            </button>
            {confirmerSuppression ? (
              <>
                <button className={boutonDanger} onClick={supprimer}>Confirmer la suppression</button>
                <button className={boutonSecondaire} onClick={() => setConfirmerSuppression(false)}>Annuler</button>
              </>
            ) : (
              <button className={boutonDanger} onClick={() => setConfirmerSuppression(true)}>Supprimer</button>
            )}
          </div>
        </div>
      </div>

      {nouveau && vehicule.documents.length === 0 && (
        <MessageSucces>Véhicule enregistré. Envoyez maintenant ses trois documents pour qu'il puisse être proposé aux clients.</MessageSucces>
      )}
      {succes && <MessageSucces>{succes}</MessageSucces>}
      {erreur && <MessageErreur>{erreur}</MessageErreur>}

      <div className={`${carte} p-4 text-sm`}>
        {vehicule.utilisable ? (
          <span className="text-green-700">✓ Ce véhicule peut être proposé dans vos offres.</span>
        ) : (
          <span className="text-slate-600">
            Ce véhicule ne peut pas encore être proposé dans vos offres :{" "}
            {!vehicule.disponible
              ? "il est marqué indisponible."
              : "tous ses documents doivent être envoyés, validés et à jour."}
          </span>
        )}
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-navy-900">Documents</h2>
        <DocumentsVehicule vehicule={vehicule} onChange={charger} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-navy-900">Informations du véhicule</h2>
        <div className={`${carte} p-6`}>
          <VehiculeFormulaire
            initial={vehicule}
            libelleBouton="Enregistrer les modifications"
            onSubmit={async (data) => {
              setSucces(null);
              setVehicule(await flotteApi.modifier(vehicule.id, data));
              setSucces("Modifications enregistrées.");
            }}
          />
        </div>
      </section>
    </div>
  );
}
