import { Fragment, useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { BadgeCheck, Info, MailCheck } from "lucide-react";
import { messageErreur } from "../../api/client";
import { BarreActions, BoutonContinuer, BoutonRetour, ErreurFormulaire, MessageInfo } from "./AuthUI";

/**
 * Saisie du code à 6 chiffres, groupés 3 + 3 pour la lecture (123 – 456).
 * Passage automatique à la case suivante, collage et remplissage automatique du code SMS.
 */
export function CodeOtp({ onChange, disabled }: { onChange: (code: string) => void; disabled?: boolean }) {
  const [cases, setCases] = useState<string[]>(Array(6).fill(""));
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  function mettreAJour(nouvelles: string[]) {
    setCases(nouvelles);
    onChange(nouvelles.join(""));
  }

  function saisir(i: number, valeur: string) {
    const chiffres = valeur.replace(/\D/g, "");
    const nouvelles = [...cases];
    if (chiffres.length > 1) {
      chiffres.slice(0, 6 - i).split("").forEach((c, j) => { nouvelles[i + j] = c; });
      mettreAJour(nouvelles);
      refs.current[Math.min(i + chiffres.length, 5)]?.focus();
      return;
    }
    nouvelles[i] = chiffres;
    mettreAJour(nouvelles);
    if (chiffres && i < 5) refs.current[i + 1]?.focus();
  }

  function touche(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !cases[i] && i > 0) refs.current[i - 1]?.focus();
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
                 aria-label={`Chiffre ${i + 1} sur 6`} autoFocus={i === 0}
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

  async function valider(e: FormEvent) {
    e.preventDefault();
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
        <CodeOtp onChange={setCode} disabled={envoi} />
      </fieldset>

      <LienRenvoi delaiInitial={delaiRenvoi} onRenvoyer={onRenvoyer} />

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
