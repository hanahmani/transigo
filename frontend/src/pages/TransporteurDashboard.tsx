import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { filApi, offresApi } from "../api/annonces";
import { flotteApi } from "../api/flotte";
import { useAuth } from "../auth/AuthContext";
import { CarteIndicateur } from "../components/AppLayout";
import { BadgeDocument, carte, formatDate } from "../components/ui";
import type { DocumentVehicule, Vehicule } from "../types";

interface Alerte {
  vehicule: Vehicule;
  document: DocumentVehicule;
}

export default function TransporteurDashboard() {
  const { t } = useTranslation();
  const { utilisateur } = useAuth();
  const [vehicules, setVehicules] = useState<Vehicule[] | null>(null);
  const [demandes, setDemandes] = useState<number | undefined>(undefined);
  const [offres, setOffres] = useState<number | undefined>(undefined);

  useEffect(() => {
    flotteApi.mesVehicules().then(setVehicules).catch(() => setVehicules([]));
    offresApi.mesOffres("EN_ATTENTE").then((p) => setOffres(p.total)).catch(() => setOffres(undefined));
    filApi.lister({}).then((p) => setDemandes(p.total)).catch(() => setDemandes(undefined));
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
        <h1 className="text-2xl font-bold text-navy-900">{t("app.bonjour", { prenom: utilisateur?.prenom })}</h1>
        <p className="text-slate-500">{t("app.espaceTransporteur")}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <CarteIndicateur titre={t("flotte.indicateurs.vehicules")} valeur={vehicules?.length}
                         note={t("flotte.indicateurs.vehiculesNote")} />
        <CarteIndicateur titre={t("flotte.indicateurs.utilisables")} valeur={vehicules?.filter((v) => v.utilisable).length}
                         note={t("flotte.indicateurs.utilisablesNote")} />
        <Link to="/transporteur/demandes" className="block rounded-xl transition hover:ring-2 hover:ring-navy-200">
          <CarteIndicateur titre={t("app.demandes")} valeur={demandes} note={t("app.demandesNote")} />
        </Link>
        <Link to="/transporteur/offres" className="block rounded-xl transition hover:ring-2 hover:ring-navy-200">
          <CarteIndicateur titre={t("app.offres")} valeur={offres} note={t("app.offresNote")} />
        </Link>
      </div>

      {(alertes.length > 0 || incomplets.length > 0) && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold text-navy-900">{t("flotte.alertes.titre")}</h2>
          <div className={`${carte} divide-y divide-slate-100`}>
            {alertes.map(({ vehicule, document }) => (
              <Link key={document.id} to={`/transporteur/vehicules/${vehicule.id}`}
                    className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50">
                <span>
                  {t("flotte.alertes.document", {
                    document: t(`flotte.documents.${document.type}`), immatriculation: vehicule.immatriculation,
                  })}
                  {document.dateExpiration && document.etat !== "REFUSE" &&
                    <span className="text-slate-500">
                      {" · "}{t("flotte.alertes.echeance", { date: formatDate(document.dateExpiration) })}
                    </span>}
                </span>
                <BadgeDocument etat={document.etat} />
              </Link>
            ))}
            {incomplets.map((v) => (
              <Link key={`incomplet-${v.id}`} to={`/transporteur/vehicules/${v.id}`}
                    className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50">
                <span>{t("flotte.alertes.incomplet", { immatriculation: v.immatriculation })}</span>
                <span className="text-sm text-navy-700">{t("app.voir")}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {vehicules?.length === 0 && (
        <div className={`${carte} mt-8 p-6`}>
          <p className="font-semibold text-navy-900">{t("flotte.alertes.commencer")}</p>
          <p className="mt-1 text-slate-500">{t("flotte.alertes.commencerTexte")}</p>
          <Link to="/transporteur/vehicules/nouveau" className="mt-4 inline-block font-semibold text-brand-600 hover:underline">
            {t("flotte.ajouter")}
          </Link>
        </div>
      )}
    </>
  );
}
