import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { PublicLayout } from "../../components/PublicLayout";
import { bouton } from "../../components/ui";

export default function Introuvable() {
  const { t } = useTranslation();
  return (
    <PublicLayout>
      <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
        <h1 className="text-3xl font-bold text-navy-900">{t("introuvable.titre")}</h1>
        <p className="mt-3 mb-8 text-slate-600">{t("introuvable.texte")}</p>
        <Link to="/" className={bouton}>{t("introuvable.retour")}</Link>
      </div>
    </PublicLayout>
  );
}
