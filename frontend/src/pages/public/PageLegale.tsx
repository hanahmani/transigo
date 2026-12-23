import { useTranslation } from "react-i18next";
import { useTauxCommission } from "../../api/referentiel";
import { pageLegale } from "../../contenu/legal";
import { PublicLayout } from "../../components/PublicLayout";

export default function PageLegaleVue({ page }: { page: "confidentialite" | "conditions" }) {
  const { i18n } = useTranslation();
  const contenu = pageLegale(page, i18n.language, useTauxCommission());
  return (
    <PublicLayout>
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {import.meta.env.DEV && (
          <p className="mb-6 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Mode développement : modèle à faire relire par un juriste et coordonnées de l'éditeur à compléter (src/config/editeur.ts).
          </p>
        )}
        <h1 className="text-3xl font-bold text-navy-900">{contenu.titre}</h1>
        <p className="mt-3 text-slate-600">{contenu.intro}</p>
        {contenu.sections.map((s) => (
          <section key={s.titre} className="mt-8">
            <h2 className="text-xl font-semibold text-navy-900">{s.titre}</h2>
            {s.paragraphes.map((p) => <p key={p} className="mt-3 leading-relaxed text-slate-700">{p}</p>)}
          </section>
        ))}
      </article>
    </PublicLayout>
  );
}
