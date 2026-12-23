import { Fragment, useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { BadgeCheck, Info, MailCheck } from "lucide-react";
import { codeErreur, messageErreur } from "../../api/client";
import { BarreActions, BoutonContinuer, BoutonRetour, ErreurFormulaire, MessageInfo } from "./AuthUI";

/** Codes d'erreur de l'API qui signifient que le code saisi n'est plus utilisable. */
const CODES_REFUSES = ["CODE_INCORRECT", "CODE_INVALIDE", "CODE_EXPIRE", "TROP_D_ESSAIS"];
export const codeRefuse = (err: unknown) => CODES_REFUSES.includes(codeErreur(err) ?? "");

/**
 * Résultat d'une saisie dans la case i : un chiffre remplace celui de la case, six chiffres (collage,
 * remplissage automatique du SMS) remplacent tout le code.
 */
export function appliquerSaisie(cases: string[], i: number, valeur: string): { cases: string[]; focus: number } {
  let chiffres = valeur.replace(/\D/g, "");
  if (chiffres.length >= 6) return { cases: chiffres.slice(0, 6).split(""), focus: 5 };
  // Sur mobile, le nouveau chiffre arrive collé à l'ancien ("4" devient "49" ou "94") : on retire l'ancien
  if (chiffres.length === 2 && cases[i]) chiffres = chiffres.replace(cases[i], "");
  const nouvelles = [...cases];
  if (!chiffres) nouvelles[i] = "";
  chiffres.slice(0, 6 - i).split("").forEach((c, j) => { nouvelles[i + j] = c; });
  return { cases: nouvelles, focus: Math.min(i + chiffres.length, 5) };
}

/**
 * Saisie du code à 6 chiffres, groupés 3 + 3 pour la lecture (123 – 456).
 * Passage automatique à la case suivante, collage et remplissage automatique du code SMS.
 * Pour vider les cases et revenir à la première, changer la `key` du composant.
 */
export function CodeOtp({ onChange, disabled }: { onChange: (code: string) => void; disabled?: boolean }) {
  const { t } = useTranslation();
  const [cases, setCases] = useState<string[]>(Array(6).fill(""));
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  function mettreAJour(nouvelles: string[]) {
    setCases(nouvelles);
    onChange(nouvelles.join(""));
  }

  function saisir(i: number, valeur: string) {
    const { cases: nouvelles, focus } = appliquerSaisie(cases, i, valeur);
    mettreAJour(nouvelles);
    refs.current[focus]?.focus();
  }

  function touche(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !cases[i] && i > 0) refs.current[i - 1]?.focus();
    // Géré ici pour que retaper le même chiffre (qui ne change pas la case) passe aussi à la suivante
    if (/^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      saisir(i, e.key);
    }
  }

  function coller(e: ClipboardEvent<HTMLInputElement>) {
    const chiffres = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (chiffres.length > 1) {
      e.preventDefault();
      saisir(0, chiffres);
    }
  }

  return (
    <div className="flex items-center gap-2" dir="ltr">
      {cases.map((c, i) => (
        <Fragment key={i}>
          {i === 3 && <span className="h-0.5 w-3 rounded bg-slate-300" aria-hidden="true" />}
          <input ref={(el) => { refs.current[i] = el; }} value={c} disabled={disabled}
                 inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} maxLength={6}
                 aria-label={t("code.chiffre", { n: i + 1 })} autoFocus={i === 0}
                 onChange={(e) => saisir(i, e.target.value)} onKeyDown={(e) => touche(i, e)} onPaste={coller}
                 className="h-14 w-full min-w-0 rounded-xl border border-slate-200 bg-white text-center text-2xl font-bold tabular-nums text-navy-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
        </Fragment>
      ))}
    </div>
  );
}

/** Lien "Renvoyer le code", désactivé pendant le délai imposé par le serveur (2 minutes). */
export function LienRenvoi({ delaiInitial, onRenvoyer }: { delaiInitial: number; onRenvoyer: () => Promise<number> }) {
  const { t } = useTranslation();
  const [restant, setRestant] = useState(delaiInitial);
  const [message, setMessage] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    if (restant <= 0) return;
    const minuterie = setInterval(() => setRestant((s) => Math.max(s - 1, 0)), 1000);
    return () => clearInterval(minuterie);
  }, [restant > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  async function renvoyer() {
    setErreur(null);
    setMessage(null);
    try {
      setRestant(await onRenvoyer());
      setMessage(t("code.renvoye"));
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  return (
    <div className="text-center text-sm">
      <span className="text-slate-500">{t("code.pasRecu")} </span>
      {restant > 0 ? (
        <span className="tabular-nums text-slate-400">{t("code.renvoyerDans", { s: restant })}</span>
      ) : (
        <button type="button" onClick={renvoyer}
                className="font-semibold text-blue-700 underline underline-offset-4">
          {t("code.renvoyer")}
        </button>
      )}
      {message && <p className="mt-1 text-brand-700">{message}</p>}
      {erreur && <p className="mt-1 text-red-700">{erreur}</p>}
    </div>
  );
}

/** Dernière étape commune : saisie du code reçu par SMS. */
export function EtapeCode({ telephone, delaiRenvoi, libelleBouton, onVerifier, onRenvoyer, onRetour }: {
  telephone: string;
  delaiRenvoi: number;
  libelleBouton: string;
  onVerifier: (code: string) => Promise<void>;
  onRenvoyer: () => Promise<number>;
  onRetour: () => void;
}) {
  const { t } = useTranslation();
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [essai, setEssai] = useState(0);

  function vider() {
    setCode("");
    setEssai((n) => n + 1);
  }

  function changer(nouveau: string) {
    setCode(nouveau);
    if (nouveau.length === 6) void envoyer(nouveau);
  }

  function valider(e: FormEvent) {
    e.preventDefault();
    void envoyer(code);
  }

  async function envoyer(code: string) {
    if (envoi) return;
    if (code.length !== 6) {
      setErreur(t("erreurs.code"));
      return;
    }
    setErreur(null);
    setEnvoi(true);
    try {
      await onVerifier(code);
    } catch (err) {
      setErreur(messageErreur(err));
      if (codeRefuse(err)) vider();
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <form onSubmit={valider} className="space-y-6">
      <div className="space-y-2">
        <MessageInfo icone={MailCheck} couleur="succes">
          <span dir="auto">{t("code.envoye", { telephone })}</span>
        </MessageInfo>
        {import.meta.env.DEV && <MessageInfo icone={Info}>{t("code.devConsole")}</MessageInfo>}
      </div>

      <fieldset>
        <legend className="mb-2 text-[13px] font-bold uppercase tracking-wide text-slate-700">
          {t("champs.code")}<span className="text-red-500" aria-hidden="true"> *</span>
        </legend>
        <CodeOtp key={essai} onChange={changer} disabled={envoi} />
      </fieldset>

      <LienRenvoi delaiInitial={delaiRenvoi} onRenvoyer={async () => {
        const delai = await onRenvoyer();
        setErreur(null);
        vider();
        return delai;
      }} />

      {erreur && <ErreurFormulaire>{erreur}</ErreurFormulaire>}

      <BarreActions>
        <BoutonRetour onClick={onRetour} />
        <BoutonContinuer disabled={envoi || code.length !== 6} icone={BadgeCheck}>
          {envoi ? t("commun.envoiEnCours") : libelleBouton}
        </BoutonContinuer>
      </BarreActions>
    </form>
  );
}
