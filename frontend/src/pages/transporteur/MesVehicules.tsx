import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { messageErreur } from "../../api/client";
import { flotteApi } from "../../api/flotte";
import { CarteIndicateur } from "../../components/AppLayout";
import { Badge, BadgeVehicule, bouton, carte, MessageErreur } from "../../components/ui";
import type { Vehicule } from "../../types";

export default function MesVehicules() {
  const [vehicules, setVehicules] = useState<Vehicule[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    flotteApi.mesVehicules().then(setVehicules).catch((err) => setErreur(messageErreur(err)));
  }, []);

  const utilisables = vehicules?.filter((v) => v.utilisable).length ?? 0;
  const capacite = vehicules?.reduce((total, v) => total + Number(v.capaciteTonnes), 0) ?? 0;
  const aTraiter = vehicules?.filter((v) => v.etatConformite !== "CONFORME").length ?? 0;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Ma flotte</h1>
          <p className="text-slate-500">Vos véhicules et leurs documents</p>
        </div>
        <Link to="/transporteur/vehicules/nouveau" className={bouton}>+ Ajouter un véhicule</Link>
      </div>

      {erreur && <div className="mb-4"><MessageErreur>{erreur}</MessageErreur></div>}

      {vehicules && vehicules.length > 0 && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <CarteIndicateur titre="Véhicules" valeur={vehicules.length} note="Dans votre flotte" />
          <CarteIndicateur titre="Utilisables" valeur={utilisables} note="Disponibles et en règle" />
          <CarteIndicateur titre="Capacité totale" valeur={`${capacite.toLocaleString("fr-TN")} t`} note="Tous véhicules" />
          <CarteIndicateur titre="À traiter" valeur={aTraiter} note="Documents manquants ou à renouveler" />
        </div>
      )}

      {vehicules === null && !erreur && <p className="text-slate-500">Chargement…</p>}

      {vehicules?.length === 0 && (
        <div className={`${carte} p-10 text-center`}>
          <p className="text-lg font-semibold text-navy-900">Aucun véhicule pour le moment</p>
          <p className="mt-1 mb-6 text-slate-500">
            Ajoutez vos véhicules pour pouvoir répondre aux demandes de transport.
          </p>
          <Link to="/transporteur/vehicules/nouveau" className={bouton}>Ajouter mon premier véhicule</Link>
        </div>
      )}

      {vehicules && vehicules.length > 0 && (
        <div className={`${carte} overflow-x-auto`}>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Immatriculation</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Capacité</th>
                <th className="px-4 py-3 font-medium">Documents</th>
                <th className="px-4 py-3 font-medium">Disponibilité</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicules.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-navy-900">{v.immatriculation}</div>
                    <div className="text-slate-400">{[v.marque, v.modele].filter(Boolean).join(" ")}</div>
                  </td>
                  <td className="px-4 py-3">{v.type.libelle}</td>
                  <td className="px-4 py-3">
                    {v.capaciteTonnes} t{v.volumeM3 ? ` · ${v.volumeM3} m³` : ""}
                  </td>
                  <td className="px-4 py-3"><BadgeVehicule etat={v.etatConformite} /></td>
                  <td className="px-4 py-3">
                    {v.disponible ? <Badge couleur="vert">Disponible</Badge> : <Badge couleur="gris">Indisponible</Badge>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/transporteur/vehicules/${v.id}`} className="font-medium text-navy-700 hover:underline">
                      Gérer →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
