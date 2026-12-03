import { useAuth } from "../auth/AuthContext";
import { CarteIndicateur } from "../components/AppLayout";

export default function TransporteurDashboard() {
  const { utilisateur } = useAuth();
  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-navy-900">Bonjour {utilisateur?.nom}</h1>
        <p className="text-slate-500">Votre espace transporteur{utilisateur?.entreprise ? ` · ${utilisateur.entreprise}` : ""}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <CarteIndicateur titre="Véhicules" note="Étape 2" />
        <CarteIndicateur titre="Demandes disponibles" note="Étape 3" />
        <CarteIndicateur titre="Offres envoyées" note="Étape 4" />
        <CarteIndicateur titre="Revenus" note="Étape 6" />
      </div>
    </>
  );
}
