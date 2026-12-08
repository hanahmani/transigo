package tn.transigo.transporteur;

import tn.transigo.referentiel.Activite;
import tn.transigo.referentiel.CategorieVehicule;
import tn.transigo.referentiel.Pays;
import tn.transigo.referentiel.ReferentielDtos.CategorieVehiculeDto;
import tn.transigo.referentiel.ReferentielDtos.PaysDto;
import tn.transigo.referentiel.ReferentielDtos.RegionDto;
import tn.transigo.referentiel.Region;
import tn.transigo.transporteur.document.DocumentTransporteur;
import tn.transigo.transporteur.document.StatutDocument;
import tn.transigo.transporteur.document.TypeDocumentTransporteur;
import tn.transigo.utilisateur.StatutCompte;
import tn.transigo.utilisateur.dto.UtilisateurDto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

public final class DossierDtos {

    private DossierDtos() {
    }

    public record ProfilDto(
            String adresse, String ville, String codePostal, String pays,
            boolean societe, String raisonSociale, String identifiantFiscal,
            String registreCommerce, String fax, String responsableAdministratif,
            Set<Activite> activites, List<PaysDto> paysDesservis, List<RegionDto> regions,
            List<CategorieVehiculeDto> categories,
            String motifRefus, Instant valideLe
    ) {
        public static ProfilDto from(ProfilTransporteur p) {
            return new ProfilDto(p.getAdresse(), p.getVille(), p.getCodePostal(), p.getPaysCode(),
                    p.isSociete(), p.getRaisonSociale(), p.getIdentifiantFiscal(),
                    p.getRegistreCommerce(), p.getFax(), p.getResponsableAdministratif(),
                    p.getActivites(),
                    p.getPaysDesservis().stream().sorted(Comparator.comparingInt(Pays::getOrdre))
                            .map(PaysDto::from).toList(),
                    p.getRegions().stream()
                            .sorted(Comparator.comparing(Region::getPaysCode).thenComparingInt(Region::getOrdre))
                            .map(RegionDto::from).toList(),
                    p.getCategories().stream()
                            .sorted(Comparator.comparing(CategorieVehicule::getActivite)
                                    .thenComparingInt(CategorieVehicule::getOrdre))
                            .map(CategorieVehiculeDto::from).toList(),
                    p.getMotifRefus(), p.getValideLe());
        }
    }

    public record DocumentDto(Long id, TypeDocumentTransporteur type, LocalDate dateExpiration,
                              StatutDocument statut, String nomFichier, long taille, Instant creeLe) {
        public static DocumentDto from(DocumentTransporteur d) {
            return new DocumentDto(d.getId(), d.getType(), d.getDateExpiration(), d.getStatut(),
                    d.getNomFichier(), d.getTaille(), d.getCreeLe());
        }
    }

    /** Document exigé pour ce transporteur, et s'il a déjà été envoyé. */
    public record DocumentRequisDto(TypeDocumentTransporteur type, boolean expirationObligatoire, boolean envoye) {
    }

    public record DossierDto(
            UtilisateurDto utilisateur,
            ProfilDto profil,
            List<DocumentDto> documents,
            List<DocumentRequisDto> documentsRequis,
            /** Au moins un véhicule avec ses trois documents envoyés. */
            boolean vehiculeComplet,
            boolean complet
    ) {
    }

    /** Ligne de la liste des transporteurs côté administrateur. */
    public record TransporteurResumeDto(
            Long id, String prenom, String nom, String telephone, String ville, String pays,
            String raisonSociale, Set<Activite> activites, StatutCompte statut,
            boolean dossierComplet, Instant creeLe
    ) {
    }

    public record PageDto<T>(List<T> contenu, int page, int taille, long total, int totalPages) {
    }

    public record RefusRequest(
            @jakarta.validation.constraints.NotBlank(message = "Le motif du refus est obligatoire")
            @jakarta.validation.constraints.Size(max = 255) String motif
    ) {
    }
}
