package tn.transigo.commun.web;

import org.springframework.http.HttpStatus;
import tn.transigo.commun.exception.ApiException;

import java.util.regex.Pattern;

/**
 * Matricule fiscal tunisien : 7 chiffres + lettre de contrôle, éventuellement suivis
 * du code TVA, du code catégorie et du numéro d'établissement (ex. 1234567A/A/M/000).
 */
public final class MatriculeFiscal {

    private static final Pattern FORMAT = Pattern.compile("^\\d{7}/?[A-Z](/?[ABDNP]/?[MPCNE]/?\\d{3})?$");

    private MatriculeFiscal() {
    }

    public static String normaliser(String saisie) {
        String m = saisie == null ? "" : saisie.replaceAll("\\s", "").toUpperCase();
        if (!FORMAT.matcher(m).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "MATRICULE_INVALIDE",
                    "Matricule fiscal invalide (ex. 1234567A/A/M/000)");
        }
        return m;
    }
}
