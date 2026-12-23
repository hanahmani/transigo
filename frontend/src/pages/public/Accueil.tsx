import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";
import { BadgeCheck, Globe2, HandCoins } from "lucide-react";
import { cleTaux, useTauxCommission } from "../../api/referentiel";
import { useAuth } from "../../auth/AuthContext";
import { iconeActivite } from "../../components/auth/AuthUI";
import { PublicLayout } from "../../components/PublicLayout";
import { formatNombre } from "../../components/ui";
import { ACTIVITES, accueil } from "../../types";

/** Page d'accueil publique. Un utilisateur connecté est envoyé directement dans son espace. */
export default function Accueil() {
  const { t } = useTranslation();
  const { utilisateur, chargement } = useAuth();
  const taux = useTauxCommission();
  if (chargement) return null;
  if (utilisateur) return <Navigate to={accueil(utilisateur)} replace />;

  return (
    <PublicLayout>
      {/* Bandeau principal : le choix du service est l'action principale */}
      <section className="bg-navy-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <h1 className="text-3xl font-bold leading-tight sm:text-5xl">{t("public.hero.titre")}</h1>
            <p className="mt-4 max-w-xl text-lg text-navy-100">{t("public.hero.texte")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/publier" className="rounded-xl bg-brand-500 px-5 py-3 font-semibold text-white shadow-lg shadow-brand-500/20 hover:bg-brand-600">
                {t("public.hero.publier")}
              </Link>
              <Link to="/inscription/transporteur" className="rounded-xl border border-white/30 px-5 py-3 font-semibold hover:bg-white/10">
                {t("public.hero.transporteur")}
              </Link>
            </div>
          </div>
          <Trajet />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="text-2xl font-bold text-navy-900">{t("public.services.titre")}</h2>
        <p className="mt-1 text-slate-500">{t("public.services.texte")}</p>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {ACTIVITES.map((a) => {
            const Icone = iconeActivite[a];
            return (
              <Link key={a} to={`/publier?service=${a}`}
                    className="group flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-md sm:p-5">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white">
                  <Icone size={22} aria-hidden="true" />
                </span>
                <span className="font-semibold leading-tight text-navy-900">{t(`annonces.services.${a}`)}</span>
                <span className="text-sm text-slate-500">{t(`public.services.${a}`)}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 className="text-2xl font-bold text-navy-900">{t("public.etapes.titre")}</h2>
          <ol className="mt-6 grid gap-6 sm:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <li key={n} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-800 font-bold text-white">{n}</span>
                <div>
                  <p className="font-semibold text-navy-900">{t(`public.etapes.e${n}.titre`)}</p>
                  <p className="mt-1 text-sm text-slate-600">{t(`public.etapes.e${n}.texte`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-12 sm:grid-cols-3 sm:px-6">
        {([["gratuit", HandCoins], ["verifies", BadgeCheck], ["zone", Globe2]] as const).map(([cle, Icone]) => (
          <div key={cle} className="flex gap-3">
            <Icone size={24} className="shrink-0 text-brand-500" aria-hidden="true" />
            <div>
              <p className="font-semibold text-navy-900">{t(`public.atouts.${cle}.titre`)}</p>
              <p className="mt-1 text-sm text-slate-600">{t(`public.atouts.${cle}.texte`)}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="px-4 pb-14 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 rounded-2xl bg-brand-500 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <p className="text-xl font-bold">{t("public.transporteur.titre")}</p>
            <p className="mt-1 text-white/90">{t("public.transporteur.texte")} {taux !== null && t(`public.transporteur.${cleTaux(taux)}`, { taux: formatNombre(taux) })}</p>
          </div>
          <Link to="/inscription/transporteur" className="shrink-0 rounded-xl bg-white px-5 py-3 text-center font-semibold text-brand-600 hover:bg-brand-50">
            {t("public.transporteur.bouton")}
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}

/** Illustration : un trajet A → B et les offres qui arrivent (vraies notions de l'app, pas de chiffres inventés). */
function Trajet() {
  const { t } = useTranslation();
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-md">
      <svg viewBox="0 0 400 260" className="w-full">
        <path d="M60 200 C 140 200, 130 70, 210 90 S 300 60, 340 60" fill="none" stroke="#f97316" strokeWidth="4"
              strokeDasharray="10 9" strokeLinecap="round" />
        <circle cx="60" cy="200" r="18" fill="#ffffff" />
        <text x="60" y="205" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0b2a6b">A</text>
        <circle cx="340" cy="60" r="18" fill="#f97316" />
        <text x="340" y="65" textAnchor="middle" fontSize="15" fontWeight="700" fill="#ffffff">B</text>
      </svg>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ top: `${44 + i * 15}%`, insetInlineStart: `${36 + i * 6}%` }}
             className="absolute w-36 rounded-xl bg-white sm:w-44 px-3 py-2 text-xs text-slate-600 shadow-lg">
          <span className="block h-2 w-16 rounded bg-slate-200" />
          <span className="mt-1.5 flex items-center justify-between">
            <span className="h-2 w-10 rounded bg-slate-100" />
            <span className="font-semibold text-navy-800">{t("public.hero.offre")}</span>
          </span>
        </div>
      ))}
    </div>
  );
}
