package tn.transigo.commun.web;

import org.springframework.http.HttpStatus;
import tn.transigo.commun.exception.ApiException;

import java.util.regex.Pattern;

/**
 * Identifiant fiscal d'une société, contrôlé selon son pays :
 * - Tunisie : matricule fiscal, 7 chiffres + lettre de contrôle, éventuellement suivis
 *   du code TVA, du code catégorie et du n° d'établissement (ex. 1234567A/A/M/000) ;
 * - Union européenne : numéro de TVA intracommunautaire, préfixé par le code du pays
 *   (ex. FR12345678901, IT12345678901 ; la Grèce utilise le préfixe EL) ;
 * - autres pays : 4 à 20 lettres ou chiffres (séparateurs ignorés).
 */
public final class IdentifiantFiscal {

    private static final Pattern MATRICULE_TN = Pattern.compile("^\\d{7}/?[A-Z](/?[ABDNP]/?[MPCNE]/?\\d{3})?$");
    private static final Pattern TVA_UE = Pattern.compile("^[A-Z]{2}[0-9A-Z+*]{2,12}$");
    private static final Pattern GENERIQUE = Pattern.compile("^[A-Z0-9]{4,20}$");

    private IdentifiantFiscal() {
    }

    public static String normaliser(String saisie, String pays, boolean ue) {
        String brut = saisie == null ? "" : saisie.replaceAll("\\s", "").toUpperCase();

        if ("TN".equals(pays)) {
            if (MATRICULE_TN.matcher(brut).matches()) return brut;
            throw invalide("Matricule fiscal invalide (ex. 1234567A/A/M/000)");
        }

        String compact = brut.replaceAll("[.\\-/]", "");
        if (ue) {
            String prefixe = "GR".equals(pays) ? "EL" : pays;
            if (!compact.startsWith(prefixe)) {
                compact = prefixe + compact;          // "12345678901" saisi en France devient "FR12345678901"
            }
            if (TVA_UE.matcher(compact).matches()) return compact;
            throw invalide("Numéro de TVA intracommunautaire invalide (ex. " + prefixe + "123456789)");
        }

        if (GENERIQUE.matcher(compact).matches()) return compact;
        throw invalide("Identifiant fiscal invalide");
    }

    private static ApiException invalide(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, "IDENTIFIANT_FISCAL_INVALIDE", message);
    }
}
