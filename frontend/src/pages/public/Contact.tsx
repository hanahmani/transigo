import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { messageErreur } from "../../api/client";
import { supportApi } from "../../api/support";
import { useAuth } from "../../auth/AuthContext";
import { PublicLayout } from "../../components/PublicLayout";
import { bouton, carte, inputClass, MessageErreur, MessageSucces } from "../../components/ui";
import { EDITEUR } from "../../config/editeur";
import { SUJETS, type SujetMessage } from "../../types";

export default function Contact() {
  const { t } = useTranslation();
  const { utilisateur } = useAuth();
  const [params] = useSearchParams();
  const sujetInitial = (SUJETS as readonly string[]).includes(params.get("sujet") ?? "") ? (params.get("sujet") as SujetMessage) : "QUESTION";
  const [form, setForm] = useState({ nom: "", contact: "", sujet: sujetInitial, message: "", site: "" });
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoye, setEnvoye] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  async function envoyer(e: FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    setErreur(null);
    try {
      await supportApi.contacter(form);
      setEnvoye(true);
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <PublicLayout>
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h1 className="text-3xl font-bold text-navy-900">{t("contact.titre")}</h1>
          <p className="mt-2 text-slate-600">{t("contact.texte", { delai: EDITEUR.delaiReponse })}</p>
          <ul className="mt-6 space-y-3 text-sm text-slate-700">
            <li className="flex gap-3"><Mail size={18} className="shrink-0 text-brand-500" aria-hidden="true" /><a href={`mailto:${EDITEUR.email}`} className="hover:underline">{EDITEUR.email}</a></li>
            {EDITEUR.telephone && <li className="flex gap-3"><Phone size={18} className="shrink-0 text-brand-500" aria-hidden="true" />{EDITEUR.telephone}</li>}
            <li className="flex gap-3"><MapPin size={18} className="shrink-0 text-brand-500" aria-hidden="true" />{EDITEUR.adresse}</li>
            <li className="flex gap-3"><Clock size={18} className="shrink-0 text-brand-500" aria-hidden="true" />{t("contact.delai", { delai: EDITEUR.delaiReponse })}</li>
          </ul>
        </div>

        <div className={`${carte} p-5 sm:p-6`}>
          {envoye ? (
            <MessageSucces>{t("contact.envoye")}</MessageSucces>
          ) : (
            <form onSubmit={envoyer} className="space-y-4">
              {!utilisateur && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-sm font-medium">{t("contact.nom")} *</span>
                    <input required maxLength={120} className={inputClass} value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-sm font-medium">{t("contact.contact")} *</span>
                    <input required maxLength={150} className={inputClass} value={form.contact} placeholder="+216… / nom@exemple.com"
                           onChange={(e) => setForm({ ...form, contact: e.target.value })} />
                  </label>
                </div>
              )}
              {utilisateur && <p className="text-sm text-slate-500">{t("contact.connecte", { nom: `${utilisateur.prenom} ${utilisateur.nom}` })}</p>}
              <label className="block">
                <span className="mb-1 block text-sm font-medium">{t("contact.sujet")} *</span>
                <select className={inputClass} value={form.sujet} onChange={(e) => setForm({ ...form, sujet: e.target.value as SujetMessage })}>
                  {SUJETS.map((s) => <option key={s} value={s}>{t(`contact.sujets.${s}`)}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium">{t("contact.message")} *</span>
                <textarea required minLength={10} maxLength={2000} rows={6} className={inputClass} value={form.message}
                          onChange={(e) => setForm({ ...form, message: e.target.value })} />
              </label>
              {/* Champ piège pour les robots, invisible pour les personnes */}
              <input type="text" name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden"
                     value={form.site} onChange={(e) => setForm({ ...form, site: e.target.value })} />
              {erreur && <MessageErreur>{erreur}</MessageErreur>}
              <button type="submit" disabled={envoi} className={`${bouton} w-full sm:w-auto`}>{t("contact.envoyer")}</button>
            </form>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
