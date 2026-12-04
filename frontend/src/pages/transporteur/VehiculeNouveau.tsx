import { Link, useNavigate } from "react-router-dom";
import { flotteApi } from "../../api/flotte";
import { carte } from "../../components/ui";
import { VehiculeFormulaire } from "./VehiculeFormulaire";

export default function VehiculeNouveau() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/transporteur/vehicules" className="text-sm text-navy-700 hover:underline">← Ma flotte</Link>
      <h1 className="mt-2 text-2xl font-bold text-navy-900">Ajouter un véhicule</h1>
      <p className="mb-6 text-slate-500">
        Vous pourrez ensuite envoyer la carte grise, l'assurance et la visite technique.
      </p>
      <div className={`${carte} p-6`}>
        <VehiculeFormulaire
          libelleBouton="Enregistrer et continuer"
          onSubmit={async (data) => {
            const v = await flotteApi.creer(data);
            navigate(`/transporteur/vehicules/${v.id}`, { state: { nouveau: true } });
          }}
        />
      </div>
    </div>
  );
}
