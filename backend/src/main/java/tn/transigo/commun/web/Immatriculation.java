package tn.transigo.commun.web;

import org.springframework.http.HttpStatus;
import tn.transigo.commun.exception.ApiException;

import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Plaques d'immatriculation, contrôlées selon le pays du véhicule :
 * - Tunisie : "123 TU 4567" (le mot تونس est accepté) ou "RS 123456" (régime suspensif) ;
 * - France : "AB-123-CD" (format SIV) ;
 * - Italie : "AB 123 CD" ;
 * - Espagne : "1234 BCD" ;
 * - autres pays : 3 à 14 lettres, chiffres, espaces ou tirets.
 * La plaque est renvoyée dans une écriture standard, pour pouvoir détecter les doublons.
 */
public final class Immatriculation {

    private static final Pattern TN = Pattern.compile("^(\\d{1,3})\\s*(?:TU|TN|تونس)\\s*(\\d{1,4})$");
    private static final Pattern TN_RS = Pattern.compile("^RS\\s*(\\d{1,6})$");
    private static final Pattern FR = Pattern.compile("^([A-Z]{2})[\\s-]?(\\d{3})[\\s-]?([A-Z]{2})$");
    private static final Pattern IT = Pattern.compile("^([A-Z]{2})\\s?(\\d{3})\\s?([A-Z]{2})$");
    private static final Pattern ES = Pattern.compile("^(\\d{4})[\\s-]?([BCDFGHJKLMNPRSTVWXYZ]{3})$");
    private static final Pattern GENERIQUE = Pattern.compile("^[A-Z0-9ÄÖÜ][A-Z0-9ÄÖÜ -]{1,12}[A-Z0-9ÄÖÜ]$");

    private static final Map<String, String> EXEMPLES = Map.of(
            "TN", "123 TU 4567",
            "FR", "AB-123-CD",
            "IT", "AB 123 CD",
            "ES", "1234 BCD");

    private Immatriculation() {
    }

    public static String normaliser(String saisie, String pays) {
        String p = saisie == null ? "" : saisie.trim().toUpperCase().replaceAll("\\s+", " ");
        Matcher m;
        switch (pays) {
            case "TN" -> {
                if ((m = TN.matcher(p)).matches()) return m.group(1) + " TU " + m.group(2);
                if ((m = TN_RS.matcher(p)).matches()) return "RS " + m.group(1);
            }
            case "FR" -> {
                if ((m = FR.matcher(p)).matches()) return m.group(1) + "-" + m.group(2) + "-" + m.group(3);
            }
            case "IT" -> {
                if ((m = IT.matcher(p)).matches()) return m.group(1) + " " + m.group(2) + " " + m.group(3);
            }
            case "ES" -> {
                if ((m = ES.matcher(p)).matches()) return m.group(1) + " " + m.group(2);
            }
            default -> {
                if (GENERIQUE.matcher(p).matches()) return p;
            }
        }
        String exemple = EXEMPLES.get(pays);
        throw new ApiException(HttpStatus.BAD_REQUEST, "IMMATRICULATION_INVALIDE",
                "Immatriculation invalide pour ce pays" + (exemple == null ? "" : " (ex. " + exemple + ")"));
    }
}
