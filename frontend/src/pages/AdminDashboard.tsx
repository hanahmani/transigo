import { useEffect, useState } from "react";
import { api, messageErreur } from "../api/client";
import type { Utilisateur } from "../types";

export default function AdminDashboard() {
  const [enAttente, setEnAttente] = useState<Utilisateur[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Utilisateur[]>("/admin/transporteurs/en-attente")
      .then((res) => setEnAttente(res.data))
      .catch((err) => setErreur(messageErreur(err)))
      .finally(() => setChargement(false));
  }, []);

  async function valider(id: number) {
    try {
      await api.put(`/admin/utilisateurs/${id}/valider`);
      setEnAttente((liste) => liste.filter((u) => u.id !== id));
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-navy-900">Administration</h1>
      <p className="mb-8 text-slate-500">Validation des comptes transporteurs</p>

      {erreur && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erreur}</p>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Transporteur</th>
              <th className="px-4 py-3 font-medium">Entreprise</th>
              <th className="px-4 py-3 font-medium">Contact</th>
              <th className="px-4 py-3 font-medium">Inscrit le</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {chargement && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Chargement…</td></tr>
            )}
            {!chargement && enAttente.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Aucun transporteur en attente</td></tr>
            )}
            {enAttente.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 font-medium text-navy-900">{u.nom}</td>
                <td className="px-4 py-3">{u.entreprise ?? "—"}</td>
                <td className="px-4 py-3">
                  <div>{u.email}</div>
                  <div className="text-slate-400">{u.telephone ?? ""}</div>
                </td>
                <td className="px-4 py-3">{new Date(u.creeLe).toLocaleDateString("fr-TN")}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => valider(u.id)}
                          className="rounded-lg bg-navy-800 px-3 py-1.5 text-white transition hover:bg-navy-700">
                    Valider
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
