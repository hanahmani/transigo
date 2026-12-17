package tn.transigo.annonce.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import tn.transigo.annonce.Annonce;
import tn.transigo.annonce.DetailsAnnonce;
import tn.transigo.annonce.Lieu;
import tn.transigo.annonce.StatutAnnonce;
import tn.transigo.referentiel.Activite;
import tn.transigo.referentiel.ReferentielDtos.CategorieVehiculeDto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public final class AnnonceDtos {

    private AnnonceDtos() {
    }

    // ---------- Requêtes ----------

    public record LieuRequest(
            @NotBlank @Size(max = 255) String adresse,
            @NotBlank @Size(min = 2, max = 2) String pays,
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double lat,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double lng
    ) {
    }

    /**
     * Publication d'une annonce. Seule la partie de détails correspondant à l'activité est attendue.
     * La distance et la durée viennent du calcul d'itinéraire du navigateur ; le serveur les contrôle.
     */
    public record AnnonceRequest(
            @NotNull Activite activite,
            @NotNull LocalDate date,
            LocalTime heure,
            LocalDate dateRetour,
            LocalTime heureRetour,
            @NotNull @Valid LieuRequest depart,
            @Valid LieuRequest arrivee,
            Long categorieId,
            @DecimalMin("0") @DecimalMax("20000") BigDecimal distanceKm,
            @Min(0) @Max(20_000) Integer dureeMin,
            @Size(max = 1000) String commentaire,
            @Valid DetailsAnnonce.Marchandise marchandise,
            @Valid DetailsAnnonce.Demenagement demenagement,
            @Valid DetailsAnnonce.Remorquage remorquage,
            @Valid DetailsAnnonce.Bus bus
    ) {
    }

    // ---------- Réponses ----------

    public record LieuDto(String adresse, String pays, BigDecimal lat, BigDecimal lng) {
        static LieuDto from(Lieu l) {
            return new LieuDto(l.getAdresse(), l.getPays(), l.getLat(), l.getLng());
        }
    }

    /**
     * Annonce vue par son client, ou par un transporteur. Pour un transporteur, `client` ne contient que
     * le prénom et l'initiale du nom : le téléphone n'est communiqué qu'après la confirmation d'une offre.
     */
    public record AnnonceDto(
            Long id,
            Activite activite,
            StatutAnnonce statut,
            LocalDate date,
            LocalTime heure,
            LocalDate dateRetour,
            LocalTime heureRetour,
            LieuDto depart,
            LieuDto arrivee,
            BigDecimal distanceKm,
            Integer dureeMin,
            boolean distanceEstimee,
            CategorieVehiculeDto categorie,
            DetailsAnnonce details,
            String commentaire,
            String client,
            Instant creeLe,
            Instant publieeLe
    ) {
        public static AnnonceDto pourClient(Annonce a) {
            return from(a, null);
        }

        public static AnnonceDto pourTransporteur(Annonce a) {
            String nom = a.getClient().getNom();
            String initiale = nom == null || nom.isBlank() ? "" : " " + nom.trim().charAt(0) + ".";
            return from(a, a.getClient().getPrenom() + initiale);
        }

        private static AnnonceDto from(Annonce a, String client) {
            return new AnnonceDto(a.getId(), a.getActivite(), a.getStatut(), a.getDateTransport(), a.getHeure(),
                    a.getDateRetour(), a.getHeureRetour(), LieuDto.from(a.getDepart()), LieuDto.from(a.getArrivee()),
                    a.getDistanceKm(), a.getDureeMin(), a.isDistanceEstimee(),
                    a.getCategorie() == null ? null : CategorieVehiculeDto.from(a.getCategorie()),
                    a.getDetails(), a.getCommentaire(), client, a.getCreeLe(), a.getPublieeLe());
        }
    }

    /** Ce qu'un transporteur peut voir : pourquoi son fil est vide, le cas échéant. */
    public record FilInfoDto(boolean compteActif, boolean vehiculeUtilisable, java.util.List<Activite> activites) {
    }
}
