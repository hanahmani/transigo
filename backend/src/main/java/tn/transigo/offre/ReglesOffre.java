package tn.transigo.offre;

import org.springframework.http.HttpStatus;
import tn.transigo.annonce.Annonce;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.flotte.Vehicule;
import tn.transigo.referentiel.Activite;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

/** Règles d'une offre, sans accès à la base. */
public final class ReglesOffre {

    private ReglesOffre() {
    }

    /** Date proposée : à partir d'aujourd'hui et au plus 7 jours après la date demandée. */
    public static void verifierDate(LocalDate proposee, LocalDate demandee, LocalDate aujourdhui) {
        if (proposee.isBefore(aujourdhui)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "DATE_PASSEE", "La date proposée est déjà passée");
        }
        if (proposee.isAfter(demandee.plusDays(OffreService.JOURS_TOLERANCE))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "DATE_TROP_TARDIVE",
                    "Proposez une date au plus " + OffreService.JOURS_TOLERANCE + " jours après la date demandée");
        }
    }

    /** Avant la date convenue, le transporteur doit confirmer explicitement qu'il commence en avance. */
    public static void verifierDemarrage(LocalDate convenue, LocalDate aujourdhui, boolean departAnticipeConfirme) {
        if (aujourdhui.isBefore(convenue) && !departAnticipeConfirme) {
            throw new ApiException(HttpStatus.CONFLICT, "DEPART_ANTICIPE",
                    "Cette course est prévue plus tard : confirmez le départ anticipé", Map.of("date", convenue.toString()));
        }
    }

    /** Le véhicule choisi doit être de la bonne activité, du type souhaité, et assez grand. */
    public static void verifierVehicule(Annonce a, Vehicule v) {
        if (v.getActivite() != a.getActivite()) {
            throw erreur("Ce véhicule n'est pas prévu pour ce service");
        }
        if (!OffreService.categorieAcceptee(a, v.getCategorie())) {
            throw erreur("Le client a demandé un autre type de véhicule");
        }
        if (a.getActivite() == Activite.MARCHANDISE && a.getPoidsKg() != null) {
            BigDecimal capaciteKg = v.getCapaciteTonnes() == null ? BigDecimal.ZERO : v.getCapaciteTonnes().multiply(BigDecimal.valueOf(1000));
            if (capaciteKg.compareTo(BigDecimal.valueOf(a.getPoidsKg())) < 0) {
                throw erreur("La charge utile de ce véhicule est insuffisante pour ce chargement");
            }
        }
        if (a.getActivite() == Activite.BUS && a.getDetails().bus() != null && v.getNbPlaces() != null) {
            int parBus = (int) Math.ceil((double) a.getDetails().bus().nbPlaces() / a.getDetails().bus().nbBus());
            if (v.getNbPlaces() < parBus) {
                throw erreur("Ce bus n'a pas assez de places (" + parBus + " nécessaires par bus)");
            }
        }
    }

    private static ApiException erreur(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, "VEHICULE_INADAPTE", message);
    }
}
