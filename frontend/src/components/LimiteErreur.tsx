import { Component, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { bouton } from "./ui";

/** Affiche un écran d'erreur au lieu d'une page blanche quand une page ne se charge pas ou plante. */
export function LimiteErreur({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <Limite chemin={pathname}>{children}</Limite>;
}

class Limite extends Component<{ chemin: string; children: ReactNode }, { enErreur: boolean }> {
  state = { enErreur: false };

  static getDerivedStateFromError() {
    return { enErreur: true };
  }

  componentDidUpdate(avant: { chemin: string }) {
    // Aller sur une autre page efface l'erreur
    if (this.state.enErreur && avant.chemin !== this.props.chemin) this.setState({ enErreur: false });
  }

  render() {
    return this.state.enErreur ? <EcranErreur /> : this.props.children;
  }
}

function EcranErreur() {
  const { t } = useTranslation();
  return (
    <div role="alert" className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <h1 className="text-2xl font-bold text-navy-900">{t("erreurPage.titre")}</h1>
      <p className="mt-3 mb-8 text-slate-600">{t("erreurPage.texte")}</p>
      <button type="button" className={bouton} onClick={() => window.location.reload()}>{t("erreurPage.recharger")}</button>
    </div>
  );
}
