package tn.transigo.flotte.dto;

import jakarta.validation.constraints.*;
import tn.transigo.flotte.Conformite;
import tn.transigo.flotte.TypeVehicule;
import tn.transigo.flotte.Vehicule;
import tn.transigo.flotte.document.DocumentVehicule;
import tn.transigo.flotte.document.StatutDocument;
import tn.transigo.flotte.document.TypeDocument;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

/** Objets échangés avec le frontend pour le module flotte. */
public final class FlotteDtos {

    private FlotteDtos() {
    }

    // ---------- Types de véhicule ----------

    public record TypeVehiculeDto(Long id, String libelle, String description, boolean actif) {
        public static TypeVehiculeDto from(TypeVehicule t) {
            return new TypeVehiculeDto(t.getId(), t.getLibelle(), t.getDescription(), t.isActif());
        }
    }

    public record TypeVehiculeRequest(
            @NotBlank(message = "Le libellé est obligatoire")
            @Size(max = 80, message = "Le libellé ne doit pas dépasser 80 caractères")
            String libelle,

            @Size(max = 255, message = "La description ne doit pas dépasser 255 caractères")
            String description,

            Boolean actif
    ) {
    }

    // ---------- Véhicules ----------

    public record VehiculeRequest(
            @NotNull(message = "Le type de véhicule est obligatoire")
            Long typeVehiculeId,

            @NotBlank(message = "L'immatriculation est obligatoire")
            @Size(min = 4, max = 20, message = "L'immatriculation doit contenir entre 4 et 20 caractères")
            String immatriculation,

            @Size(max = 60) String marque,
            @Size(max = 60) String modele,

            @Min(value = 1970, message = "Année invalide")
            @Max(value = 2100, message = "Année invalide")
            Integer annee,

            @NotNull(message = "La capacité est obligatoire")
            @DecimalMin(value = "0.1", message = "La capacité doit être supérieure à 0")
            @DecimalMax(value = "100", message = "La capacité ne doit pas dépasser 100 tonnes")
            BigDecimal capaciteTonnes,

            @DecimalMin(value = "0.1", message = "Le volume doit être supérieur à 0")
            @DecimalMax(value = "200", message = "Le volume ne doit pas dépasser 200 m³")
            BigDecimal volumeM3
    ) {
    }

    public record DisponibiliteRequest(@NotNull Boolean disponible) {
    }

    public record VehiculeDto(
            Long id,
            String immatriculation,
            TypeVehiculeDto type,
            String marque,
            String modele,
            Integer annee,
            BigDecimal capaciteTonnes,
            BigDecimal volumeM3,
            boolean disponible,
            Conformite.EtatVehicule etatConformite,
            boolean utilisable,
            List<DocumentDto> documents,
            Instant creeLe
    ) {
        public static VehiculeDto from(Vehicule v) {
            LocalDate aujourdhui = LocalDate.now();
            List<DocumentDto> docs = v.getDocuments().stream()
                    .sorted(Comparator.comparing(DocumentVehicule::getType))
                    .map(d -> DocumentDto.from(d, aujourdhui))
                    .toList();
            return new VehiculeDto(v.getId(), v.getImmatriculation(), TypeVehiculeDto.from(v.getType()),
                    v.getMarque(), v.getModele(), v.getAnnee(), v.getCapaciteTonnes(), v.getVolumeM3(),
                    v.isDisponible(),
                    Conformite.etatVehicule(v.getDocuments(), aujourdhui),
                    Conformite.estUtilisable(v, aujourdhui),
                    docs, v.getCreeLe());
        }
    }

    // ---------- Documents ----------

    public record DocumentDto(
            Long id,
            TypeDocument type,
            LocalDate dateExpiration,
            StatutDocument statut,
            String motifRefus,
            String nomFichier,
            long taille,
            Conformite.EtatDocument etat,
            Instant creeLe
    ) {
        public static DocumentDto from(DocumentVehicule d, LocalDate aujourdhui) {
            return new DocumentDto(d.getId(), d.getType(), d.getDateExpiration(), d.getStatut(),
                    d.getMotifRefus(), d.getNomFichier(), d.getTaille(),
                    Conformite.etatDocument(d, aujourdhui), d.getCreeLe());
        }
    }

    /** Document à vérifier, avec le contexte utile à l'administrateur. */
    public record DocumentEnAttenteDto(
            DocumentDto document,
            Long vehiculeId,
            String immatriculation,
            String transporteur,
            String entreprise
    ) {
        /** {@code entreprise} : raison sociale du profil transporteur (null si absent). */
        public static DocumentEnAttenteDto from(DocumentVehicule d, String entreprise) {
            Vehicule v = d.getVehicule();
            return new DocumentEnAttenteDto(DocumentDto.from(d, LocalDate.now()), v.getId(),
                    v.getImmatriculation(), v.getTransporteur().getNom(), entreprise);
        }
    }

    public record RefusRequest(
            @NotBlank(message = "Le motif du refus est obligatoire")
            @Size(max = 255, message = "Le motif ne doit pas dépasser 255 caractères")
            String motif
    ) {
    }
}
