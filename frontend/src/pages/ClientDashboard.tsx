import { useAuth } from "../auth/AuthContext";
import { CarteIndicateur } from "../components/AppLayout";

export default function ClientDashboard() {
  const { utilisateur } = useAuth();
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Bonjour {utilisateur?.nom}</h1>
          <p className="text-slate-500">Votre espace expéditeur</p>
        </div>
        <button disabled title="Disponible à l'étape 3"
                className="rounded-lg bg-brand-500 px-4 py-2.5 font-semibold text-white opacity-60">
          + Nouvelle demande de transport
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <CarteIndicateur titre="Demandes créées" note="Étape 3" />
        <CarteIndicateur titre="Offres reçues" note="Étape 4" />
        <CarteIndicateur titre="Transports en cours" note="Étape 5" />
        <CarteIndicateur titre="Factures" note="Étape 6" />
      </div>
    </>
  );
}
