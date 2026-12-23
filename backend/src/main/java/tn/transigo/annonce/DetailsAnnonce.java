package tn.transigo.annonce;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import tn.transigo.annonce.Listes.*;

import java.math.BigDecimal;
import java.util.Set;

/**
 * Informations propres au service, stockées en JSON dans `annonce.details`.
 * Une seule des quatre parties est renseignée : celle de l'activité de l'annonce.
 */
public record DetailsAnnonce(
        Marchandise marchandise,
        Demenagement demenagement,
        Remorquage remorquage,
        Bus bus
) {

    public record Marchandise(
            @NotNull NatureMarchandise nature,
            @NotNull Conditionnement conditionnement,
            @NotNull @Min(1) @Max(60_000) Integer poidsKg,
            @DecimalMin("0.1") @DecimalMax("200") BigDecimal volumeM3,
            @Min(1) @Max(10_000) Integer quantite,
            Set<OptionMarchandise> options
    ) {
    }

    public record Demenagement(
            @NotNull TypeBiens biens,
            @NotNull @Min(0) @Max(60) Integer etageDepart,
            boolean ascenseurDepart,
            @NotNull @Min(0) @Max(60) Integer etageArrivee,
            boolean ascenseurArrivee,
            @DecimalMin("1") @DecimalMax("200") BigDecimal volumeM3,
            Set<ContenuDemenagement> contenu,
            Set<OptionDemenagement> options
    ) {
    }

    public record Remorquage(
            @NotNull ServiceRemorquage service,
            @NotNull VehiculeRemorque vehicule,
            Set<ContrainteRemorquage> contraintes,
            @Min(0) @Max(8) Integer passagers
    ) {
    }

    public record Bus(
            @NotNull @Min(1) @Max(500) Integer nbPlaces,
            @NotNull @Min(1) @Max(20) Integer nbBus,
            @NotNull TypeVoyage voyage,
            boolean allerRetour,
            Set<OptionBus> options
    ) {
    }
}
