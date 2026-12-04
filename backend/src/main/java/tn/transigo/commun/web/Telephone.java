package tn.transigo.commun.web;

import com.google.i18n.phonenumbers.NumberParseException;
import com.google.i18n.phonenumbers.PhoneNumberUtil;
import com.google.i18n.phonenumbers.PhoneNumberUtil.PhoneNumberFormat;
import com.google.i18n.phonenumbers.PhoneNumberUtil.PhoneNumberType;
import com.google.i18n.phonenumbers.Phonenumber.PhoneNumber;
import org.springframework.http.HttpStatus;
import tn.transigo.commun.exception.ApiException;

import java.util.Set;

/**
 * Numéros de téléphone internationaux, stockés au format E.164 (ex. "+21622353574", "+33612345678").
 * La validation s'appuie sur libphonenumber (Google). Le numéro doit pouvoir recevoir un SMS.
 */
public final class Telephone {

    private static final PhoneNumberUtil UTIL = PhoneNumberUtil.getInstance();

    /** Pays utilisé quand le numéro est saisi sans indicatif. */
    public static final String PAYS_PAR_DEFAUT = "TN";

    /** Types acceptés : un numéro fixe ne reçoit pas les codes SMS. */
    private static final Set<PhoneNumberType> TYPES_SMS = Set.of(
            PhoneNumberType.MOBILE, PhoneNumberType.FIXED_LINE_OR_MOBILE);

    private Telephone() {
    }

    /** "+33 6 12 34 56 78", "0033612345678" ou "22 353 574" (Tunisie par défaut) deviennent du E.164. */
    public static String normaliser(String saisie) {
        String resultat = normaliserOuNull(saisie);
        if (resultat == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "TELEPHONE_INVALIDE",
                    "Numéro de mobile invalide : il doit pouvoir recevoir un SMS (les numéros fixes ou VoIP sont refusés).");
        }
        return resultat;
    }

    public static String normaliserOuNull(String saisie) {
        if (saisie == null || saisie.isBlank()) {
            return null;
        }
        String texte = saisie.trim();
        if (texte.startsWith("00")) {
            texte = "+" + texte.substring(2);
        }
        try {
            PhoneNumber numero = UTIL.parse(texte, PAYS_PAR_DEFAUT);
            if (!UTIL.isValidNumber(numero) || !TYPES_SMS.contains(UTIL.getNumberType(numero))) {
                return null;
            }
            return UTIL.format(numero, PhoneNumberFormat.E164);
        } catch (NumberParseException e) {
            return null;
        }
    }

    /** Code ISO du pays du numéro, ex. "FR" pour "+33612345678". */
    public static String pays(String e164) {
        try {
            return UTIL.getRegionCodeForNumber(UTIL.parse(e164, PAYS_PAR_DEFAUT));
        } catch (NumberParseException e) {
            return null;
        }
    }

    /** "+33612345678" devient "+33 ••• 678" pour l'affichage. */
    public static String masquer(String e164) {
        if (e164 == null || e164.length() < 7) {
            return e164;
        }
        try {
            int indicatif = UTIL.parse(e164, PAYS_PAR_DEFAUT).getCountryCode();
            return "+" + indicatif + " ••• " + e164.substring(e164.length() - 3);
        } catch (NumberParseException e) {
            return "••• " + e164.substring(e164.length() - 3);
        }
    }
}
