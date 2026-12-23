package tn.transigo.flotte.dto;

import jakarta.validation.constraints.*;
import tn.transigo.flotte.AnneeVehicule;
import tn.transigo.flotte.Conformite;
import tn.transigo.flotte.Equipement;
import tn.transigo.flotte.Vehicule;
import tn.transigo.flotte.document.DocumentVehicule;
import tn.transigo.flotte.document.StatutDocument;
import tn.transigo.flotte.document.TypeDocument;
import tn.transigo.referentiel.Activite;
import tn.transigo.referentiel.ReferentielDtos.CategorieVehiculeDto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

/** Objets échangés avec le frontend pour le module flotte. */
public final class FlotteDtos {

    private FlotteDtos() {
    }

    // ---------- Véhicules ----------

    /**
     * Les champs de capacité utiles dépendent de l'activité de la catégorie (contrôlés par le service) :
     * marchandise -> capaciteTonnes ; déménagement -> volumeM3 ; remorquage -> capaciteTonnes (charge remorquable) ;
     * bus -> nbPlaces.
     */
    public record VehiculeRequest(
            @NotNull(message = "La catégorie de véhicule est obligatoire")
            Long categorieId,

            @NotBlank(message = "Le pays d'immatriculation est obligatoire")
            @Size(min = 2, max = 2)
            String pays,

            @NotBlank(message = "L'immatriculation est obligatoire")
            @Size(max = 20, message = "L'immatriculation ne doit pas dépasser 20 caractères")
            String immatriculation,

            @Size(max = 60) String marque,
            @Size(max = 60) String modele,

            @AnneeVehicule
            Integer annee,

            @DecimalMin(value = "0.1", message = "La capacité doit être supérieure à 0")
            @DecimalMax(value = "60", message = "La capacité ne doit pas dépasser 60 tonnes")
            BigDecimal capaciteTonnes,

            @DecimalMin(value = "0.5", message = "Le volume doit être supérieur à 0")
            @DecimalMax(value = "200", message = "Le volume ne doit pas dépasser 200 m³")
            BigDecimal volumeM3,

            @Min(value = 4, message = "Un bus compte au moins 4 places")
            @Max(value = 100, message = "Le nombre de places ne doit pas dépasser 100")
            Integer nbPlaces,

            Set<Equipement> equipements
    ) {
    }

    public record DisponibiliteRequest(@NotNull Boolean disponible) {
    }

    public record VehiculeDto(
            Long id,
            CategorieVehiculeDto categorie,
            Activite activite,
            String pays,
            String immatriculation,
            String marque,
            String modele,
            Integer annee,
            BigDecimal capaciteTonnes,
            BigDecimal volumeM3,
            Integer nbPlaces,
            Set<Equipement> equipements,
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
            return new VehiculeDto(v.getId(), CategorieVehiculeDto.from(v.getCategorie()), v.getActivite(),
                    v.getPaysCode(), v.getImmatriculation(), v.getMarque(), v.getModele(), v.getAnnee(),
                    v.getCapaciteTonnes(), v.getVolumeM3(), v.getNbPlaces(), Set.copyOf(v.getEquipements()),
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
            Long transporteurId,
            String transporteur,
            String entreprise
    ) {
        /** {@code entreprise} : raison sociale si le transporteur est une société, sinon null. */
        public static DocumentEnAttenteDto from(DocumentVehicule d, String entreprise) {
            Vehicule v = d.getVehicule();
            return new DocumentEnAttenteDto(DocumentDto.from(d, LocalDate.now()), v.getId(),
                    v.getImmatriculation(), v.getTransporteur().getId(),
                    v.getTransporteur().getPrenom() + " " + v.getTransporteur().getNom(), entreprise);
        }
    }

    public record RefusRequest(
            @NotBlank(message = "Le motif du refus est obligatoire")
            @Size(max = 255, message = "Le motif ne doit pas dépasser 255 caractères")
            String motif
    ) {
    }
}
