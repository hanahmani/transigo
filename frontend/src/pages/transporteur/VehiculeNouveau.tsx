import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { flotteApi } from "../../api/flotte";
import { carte } from "../../components/ui";
import { VehiculeFormulaire } from "./VehiculeFormulaire";

export default function VehiculeNouveau() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/transporteur/vehicules" className="text-sm text-navy-700 hover:underline">← {t("flotte.detail.retour")}</Link>
      <h1 className="mt-2 text-2xl font-bold text-navy-900">{t("flotte.nouveau.titre")}</h1>
      <p className="mb-6 text-slate-500">{t("flotte.nouveau.texte")}</p>
      <div className={`${carte} p-4 sm:p-6`}>
        <VehiculeFormulaire
          libelleBouton={t("flotte.nouveau.bouton")}
          onSubmit={async (data) => {
            const v = await flotteApi.creer(data);
            navigate(`/transporteur/vehicules/${v.id}`, { state: { nouveau: true } });
          }}
        />
      </div>
    </div>
  );
}
