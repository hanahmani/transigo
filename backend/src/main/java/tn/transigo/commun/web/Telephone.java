package tn.transigo.commun.web;

import org.springframework.http.HttpStatus;
import tn.transigo.commun.exception.ApiException;

import java.util.regex.Pattern;

/** Numéros tunisiens : 8 chiffres, stockés au format international "+216XXXXXXXX". */
public final class Telephone {

    private static final Pattern NATIONAL = Pattern.compile("^[2-9]\\d{7}$");

    private Telephone() {
    }

    /** "22 353 574", "+216 22353574" ou "0021622353574" deviennent "+21622353574". */
    public static String normaliser(String saisie) {
        String resultat = normaliserOuNull(saisie);
        if (resultat == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "TELEPHONE_INVALIDE",
                    "Numéro de téléphone invalide : 8 chiffres attendus (ex. 22 123 456)");
        }
        return resultat;
    }

    public static String normaliserOuNull(String saisie) {
        if (saisie == null) {
            return null;
        }
        String chiffres = saisie.replaceAll("[\\s.\\-()]", "");
        if (chiffres.startsWith("+216")) {
            chiffres = chiffres.substring(4);
        } else if (chiffres.startsWith("00216")) {
            chiffres = chiffres.substring(5);
        } else if (chiffres.startsWith("216") && chiffres.length() == 11) {
            chiffres = chiffres.substring(3);
        }
        return NATIONAL.matcher(chiffres).matches() ? "+216" + chiffres : null;
    }

    /** "+21622353574" devient "+216 •• ••• 574" pour l'affichage. */
    public static String masquer(String telephone) {
        if (telephone == null || telephone.length() < 7) {
            return telephone;
        }
        return "+216 •• ••• " + telephone.substring(telephone.length() - 3);
    }
}
