package tn.transigo.annonce;

import org.springframework.http.HttpStatus;
import tn.transigo.annonce.Listes.ServiceRemorquage;
import tn.transigo.annonce.dto.AnnonceDtos.AnnonceRequest;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.referentiel.Activite;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Règles métier d'une annonce, sans accès à la base (faciles à tester). */
public final class ReglesAnnonce {

    /** Une annonce peut être publiée jusqu'à 90 jours à l'avance. */
    public static final int JOURS_MAX = 90;
    /** Un client ne peut pas avoir plus de 20 annonces ouvertes en même temps. */
    public static final int ANNONCES_OUVERTES_MAX = 20;
    /** Facteur appliqué à la distance à vol d'oiseau quand l'itinéraire n'est pas connu. */
    static final double MAJORATION_ROUTE = 1.3;

    private ReglesAnnonce() {
    }

    /** Ne garde que la partie de détails de l'activité, et exige qu'elle soit renseignée. */
    public static DetailsAnnonce details(AnnonceRequest req) {
        DetailsAnnonce d = switch (req.activite()) {
            case MARCHANDISE -> req.marchandise() == null ? null : new DetailsAnnonce(req.marchandise(), null, null, null);
            case DEMENAGEMENT -> req.demenagement() == null ? null : new DetailsAnnonce(null, req.demenagement(), null, null);
            case REMORQUAGE -> req.remorquage() == null ? null : new DetailsAnnonce(null, null, req.remorquage(), null);
            case BUS -> req.bus() == null ? null : new DetailsAnnonce(null, null, null, req.bus());
        };
        if (d == null) {
            throw erreur("DETAILS_REQUIS", "Les informations du service « " + Listes.nom(req.activite()) + " » sont manquantes");
        }
        return d;
    }

    /** Date dans les 90 prochains jours ; pour un bus : heure obligatoire et retour cohérent. */
    public static void verifierDates(AnnonceRequest req, LocalDate aujourdhui) {
        if (req.date().isBefore(aujourdhui)) {
            throw erreur("DATE_PASSEE", "La date du transport est déjà passée");
        }
        if (req.date().isAfter(aujourdhui.plusDays(JOURS_MAX))) {
            throw erreur("DATE_TROP_LOINTAINE", "La date du transport doit être dans les " + JOURS_MAX + " prochains jours");
        }
        if (req.activite() != Activite.BUS) {
            return;
        }
        if (req.heure() == null) {
            throw erreur("HEURE_REQUISE", "Indiquez l'heure de départ du bus");
        }
        if (req.bus() != null && req.bus().allerRetour()) {
            if (req.dateRetour() == null || req.heureRetour() == null) {
                throw erreur("RETOUR_REQUIS", "Indiquez la date et l'heure du retour");
            }
            if (!LocalDateTime.of(req.dateRetour(), req.heureRetour()).isAfter(LocalDateTime.of(req.date(), req.heure()))) {
                throw erreur("RETOUR_INVALIDE", "Le retour doit avoir lieu après le départ");
            }
            if (req.dateRetour().isAfter(req.date().plusDays(30))) {
                throw erreur("RETOUR_INVALIDE", "Le retour doit avoir lieu dans les 30 jours qui suivent le départ");
            }
        }
    }

    /** Un dépannage sur place n'a pas de lieu d'arrivée ; tous les autres services en ont un. */
    public static boolean arriveeRequise(AnnonceRequest req) {
        return !(req.activite() == Activite.REMORQUAGE && req.remorquage() != null
                && req.remorquage().service() == ServiceRemorquage.DEPANNAGE_SUR_PLACE);
    }

    /** Départ et arrivée doivent être deux lieux différents (moins de 20 m d'écart : même lieu). */
    public static void verifierLieux(Lieu depart, Lieu arrivee) {
        double km = volOiseauKm(depart.getLat().doubleValue(), depart.getLng().doubleValue(),
                arrivee.getLat().doubleValue(), arrivee.getLng().doubleValue());
        if (km < 0.02) {
            throw erreur("LIEUX_IDENTIQUES", "Le départ et l'arrivée doivent être deux lieux différents");
        }
    }

    /** Distance à vol d'oiseau (formule de haversine), en km. */
    public static double volOiseauKm(double lat1, double lng1, double lat2, double lng2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 2 * r * Math.asin(Math.sqrt(a));
    }

    public record Distance(BigDecimal km, Integer dureeMin, boolean estimee) {
    }

    /**
     * Garde la distance par la route calculée par le navigateur si elle est plausible
     * (entre 0,9 et 3 fois le vol d'oiseau, avec une marge pour les trajets courts).
     * Sinon : vol d'oiseau majoré de 30 %, signalé comme estimation, sans durée.
     */
    public static Distance distanceRetenue(BigDecimal routeKm, Integer dureeMin, double volOiseauKm) {
        boolean plausible = routeKm != null
                && routeKm.doubleValue() >= volOiseauKm * 0.9 - 1
                && routeKm.doubleValue() <= volOiseauKm * 3 + 30;
        if (plausible) {
            return new Distance(routeKm.setScale(1, RoundingMode.HALF_UP), dureeMin, false);
        }
        return new Distance(BigDecimal.valueOf(volOiseauKm * MAJORATION_ROUTE).setScale(1, RoundingMode.HALF_UP), null, true);
    }

    private static ApiException erreur(String code, String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, code, message);
    }
}
