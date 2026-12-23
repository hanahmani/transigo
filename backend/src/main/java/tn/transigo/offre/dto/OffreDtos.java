package tn.transigo.offre.dto;

import jakarta.validation.constraints.*;
import tn.transigo.annonce.dto.AnnonceDtos.AnnonceDto;
import tn.transigo.flotte.Equipement;
import tn.transigo.offre.Offre;
import tn.transigo.offre.StatutOffre;
import tn.transigo.referentiel.ReferentielDtos.CategorieVehiculeDto;
import tn.transigo.transporteur.ProfilTransporteur;
import tn.transigo.utilisateur.Utilisateur;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Set;

public final class OffreDtos {

    private OffreDtos() {
    }

    public record OffreRequest(
            @NotNull @DecimalMin("1") @DecimalMax("1000000") BigDecimal prix,
            @NotNull LocalDate date,
            LocalTime heure,
            @NotNull Long vehiculeId,
            @Size(max = 500) String message
    ) {
    }

    /**
     * Le transporteur vu par le client. {@code nom} : prénom et initiale tant que son offre n'est pas confirmée
     * (même pour une société), nom complet ou raison sociale ensuite.
     */
    public record TransporteurPublicDto(Long id, String nom, String ville, String pays, Instant membreDepuis,
                                        long coursesRealisees) {
        public static TransporteurPublicDto from(Utilisateur u, ProfilTransporteur p, long courses, boolean nomComplet) {
            String nom = nomComplet ? nomComplet(u, p) : u.getPrenom() + " " + initiale(u.getNom());
            return new TransporteurPublicDto(u.getId(), nom.trim(), p == null ? null : p.getVille(), u.getPaysCode(),
                    p != null && p.getValideLe() != null ? p.getValideLe() : u.getCreeLe(), courses);
        }

        private static String nomComplet(Utilisateur u, ProfilTransporteur p) {
            return p != null && p.isSociete() && p.getRaisonSociale() != null && !p.getRaisonSociale().isBlank()
                    ? p.getRaisonSociale()
                    : u.getPrenom() + " " + u.getNom();
        }

        private static String initiale(String nom) {
            return nom == null || nom.isBlank() ? "" : nom.trim().charAt(0) + ".";
        }
    }

    public record VehiculeOffreDto(Long id, CategorieVehiculeDto categorie, String marque, Integer annee,
                                   BigDecimal capaciteTonnes, BigDecimal volumeM3, Integer nbPlaces,
                                   Set<Equipement> equipements) {
    }

    /** Coordonnées révélées après la confirmation (au client : le transporteur ; au transporteur : le client). */
    public record ContactDto(String nom, String telephone, String immatriculation) {
    }

    public record OffreDto(
            Long id,
            Long annonceId,
            StatutOffre statut,
            BigDecimal prix,
            String devise,
            LocalDate date,
            LocalTime heure,
            String message,
            TransporteurPublicDto transporteur,
            VehiculeOffreDto vehicule,
            ContactDto contact,
            BigDecimal commission,
            /** Transporteur : la course est confirmée mais prévue un autre jour, après aujourd'hui. */
            boolean departAnticipe,
            Instant creeLe,
            Instant modifieeLe
    ) {
        public static OffreDto from(Offre o, TransporteurPublicDto t, ContactDto contact, boolean avecCommission,
                                    boolean departAnticipe) {
            var v = o.getVehicule();
            return new OffreDto(o.getId(), o.getAnnonce().getId(), o.getStatut(), o.getPrix(), o.getDevise(),
                    o.getDateProposee(), o.getHeureProposee(), o.getMessage(), t,
                    new VehiculeOffreDto(v.getId(), CategorieVehiculeDto.from(v.getCategorie()), v.getMarque(), v.getAnnee(),
                            v.getCapaciteTonnes(), v.getVolumeM3(), v.getNbPlaces(), Set.copyOf(v.getEquipements())),
                    contact, avecCommission ? o.getCommission() : null, departAnticipe, o.getCreeLe(), o.getModifieeLe());
        }
    }

    /** Un véhicule déjà pris par une course confirmée ce jour-là. */
    public record OccupationDto(Long vehiculeId, LocalDate date, Long annonceId) {
    }

    /** « Mes offres » du transporteur : l'offre et l'annonce concernée. */
    public record MonOffreDto(OffreDto offre, AnnonceDto annonce) {
    }
}
