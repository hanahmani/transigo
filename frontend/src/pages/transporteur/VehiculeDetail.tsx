import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { messageErreur } from "../../api/client";
import { flotteApi } from "../../api/flotte";
import { useLibelle } from "../../api/referentiel";
import { resumeCapacite } from "../../components/flotte";
import {
  BadgeVehicule, boutonDanger, boutonSecondaire, carte, MessageErreur, MessageSucces,
} from "../../components/ui";
import { drapeau, type Vehicule } from "../../types";
import { DocumentsVehicule } from "./DocumentsVehicule";
import { VehiculeFormulaire } from "./VehiculeFormulaire";

export default function VehiculeDetail() {
  const { t } = useTranslation();
  const { libelle } = useLibelle();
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
        <Link to="/transporteur/vehicules" className="text-navy-700 hover:underline">← {t("flotte.detail.retour")}</Link>
      </div>
    );
  }
  if (!vehicule) return <p className="text-slate-500">{t("app.chargement")}</p>;

  function effacerMessages() {
    setErreur(null);
    setSucces(null);
  }

  async function basculerDisponibilite() {
    effacerMessages();
    try {
      setVehicule(await flotteApi.disponibilite(vehicule!.id, !vehicule!.disponible));
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  async function supprimer() {
    effacerMessages();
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
        <Link to="/transporteur/vehicules" className="text-sm text-navy-700 hover:underline">← {t("flotte.detail.retour")}</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold tracking-wide text-navy-900">
                {vehicule.immatriculation} <span className="text-xl" title={vehicule.pays}>{drapeau(vehicule.pays)}</span>
              </h1>
              <BadgeVehicule etat={vehicule.etatConformite} />
            </div>
            <p className="text-slate-500">
              {libelle(vehicule.categorie)} · {resumeCapacite(vehicule, t)}
              {vehicule.marque ? ` · ${vehicule.marque} ${vehicule.modele ?? ""}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={boutonSecondaire} onClick={basculerDisponibilite}>
              {vehicule.disponible ? t("flotte.detail.marquerIndisponible") : t("flotte.detail.marquerDisponible")}
            </button>
            {confirmerSuppression ? (
              <>
                <button className={boutonDanger} onClick={supprimer}>{t("flotte.detail.confirmer")}</button>
                <button className={boutonSecondaire} onClick={() => setConfirmerSuppression(false)}>{t("flotte.detail.annuler")}</button>
              </>
            ) : (
              <button className={boutonDanger} onClick={() => setConfirmerSuppression(true)}>{t("flotte.detail.supprimer")}</button>
            )}
          </div>
        </div>
      </div>

      {nouveau && vehicule.documents.length === 0 && !succes && !erreur && (
        <MessageSucces>{t("flotte.detail.enregistre")}</MessageSucces>
      )}
      {succes && <MessageSucces>{succes}</MessageSucces>}
      {erreur && <MessageErreur>{erreur}</MessageErreur>}

      <div className={`${carte} p-4 text-sm`}>
        {vehicule.utilisable ? (
          <span className="text-green-700">✓ {t("flotte.detail.utilisable")}</span>
        ) : (
          <span className="text-slate-600">
            {t("flotte.detail.nonUtilisable")}{" "}
            {!vehicule.disponible ? t("flotte.detail.raisonIndisponible") : t(vehicule.etatConformite === "EN_VERIFICATION" ? "flotte.detail.raisonVerification" : "flotte.detail.raisonDocuments")}
          </span>
        )}
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-navy-900">{t("flotte.detail.documents")}</h2>
        <DocumentsVehicule vehicule={vehicule} onChange={charger} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-navy-900">{t("flotte.detail.informations")}</h2>
        <div className={`${carte} p-4 sm:p-6`}>
          <VehiculeFormulaire
            initial={vehicule}
            libelleBouton={t("flotte.detail.enregistrer")}
            onSubmit={async (data) => {
              effacerMessages();
              setVehicule(await flotteApi.modifier(vehicule.id, data));
              setSucces(t("flotte.detail.modifie"));
            }}
          />
        </div>
      </section>
    </div>
  );
}
