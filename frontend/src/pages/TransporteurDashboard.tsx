import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { flotteApi } from "../api/flotte";
import { useAuth } from "../auth/AuthContext";
import { CarteIndicateur } from "../components/AppLayout";
import { BadgeDocument, carte, formatDate } from "../components/ui";
import { libelleDocumentVehicule, type DocumentVehicule, type Vehicule } from "../types";

interface Alerte {
  vehicule: Vehicule;
  document: DocumentVehicule;
}

export default function TransporteurDashboard() {
  const { utilisateur } = useAuth();
  const [vehicules, setVehicules] = useState<Vehicule[] | null>(null);

  useEffect(() => {
    flotteApi.mesVehicules().then(setVehicules).catch(() => setVehicules([]));
  }, []);

  // Documents expirés, refusés ou qui expirent dans les 30 jours
  const alertes: Alerte[] = (vehicules ?? []).flatMap((v) =>
    v.documents
      .filter((d) => d.etat === "EXPIRE" || d.etat === "EXPIRE_BIENTOT" || d.etat === "REFUSE")
      .map((d) => ({ vehicule: v, document: d })),
  );
  const incomplets = (vehicules ?? []).filter((v) => v.etatConformite === "A_COMPLETER");

  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-navy-900">Bonjour {utilisateur?.prenom}</h1>
        <p className="text-slate-500">
          Votre espace transporteur
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <CarteIndicateur titre="Véhicules" valeur={vehicules?.length} note="Dans votre flotte" />
        <CarteIndicateur titre="Véhicules utilisables" valeur={vehicules?.filter((v) => v.utilisable).length}
                         note="Disponibles et en règle" />
        <CarteIndicateur titre="Demandes disponibles" note="Étape Annonces" />
        <CarteIndicateur titre="Offres envoyées" note="Étape Offres" />
      </div>

      {(alertes.length > 0 || incomplets.length > 0) && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold text-navy-900">À traiter</h2>
          <div className={`${carte} divide-y divide-slate-100`}>
            {alertes.map(({ vehicule, document }) => (
              <Link key={document.id} to={`/transporteur/vehicules/${vehicule.id}`}
                    className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50">
                <span>
                  <strong>{libelleDocumentVehicule[document.type]}</strong> du véhicule {vehicule.immatriculation}
                  {document.dateExpiration && document.etat !== "REFUSE" &&
                    <span className="text-slate-500"> · échéance {formatDate(document.dateExpiration)}</span>}
                </span>
                <BadgeDocument etat={document.etat} />
              </Link>
            ))}
            {incomplets.map((v) => (
              <Link key={`incomplet-${v.id}`} to={`/transporteur/vehicules/${v.id}`}
                    className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50">
                <span>Dossier du véhicule <strong>{v.immatriculation}</strong> à compléter ou en vérification</span>
                <span className="text-sm text-navy-700">Voir →</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {vehicules?.length === 0 && (
        <div className={`${carte} mt-8 p-6`}>
          <p className="font-semibold text-navy-900">Commencez par déclarer votre flotte</p>
          <p className="mt-1 text-slate-500">
            Vos véhicules et leurs documents sont nécessaires pour répondre aux demandes des clients.
          </p>
          <Link to="/transporteur/vehicules/nouveau" className="mt-4 inline-block font-semibold text-brand-600 hover:underline">
            Ajouter un véhicule →
          </Link>
        </div>
      )}
    </>
  );
}
