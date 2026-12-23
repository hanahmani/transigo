package tn.transigo.portefeuille;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.notification.NotificationService;
import tn.transigo.notification.TypeNotification;
import tn.transigo.transporteur.DossierDtos.PageDto;
import tn.transigo.utilisateur.Role;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * Solde prépayé des transporteurs. Une commission (taux en %, 0 pendant le lancement) est débitée
 * quand un client confirme une offre ; elle est remboursée si le client annule la course.
 * Sans paiement en ligne, la recharge est enregistrée par l'administrateur après réception du paiement.
 */
@Service
@Transactional
public class PortefeuilleService {

    public record PortefeuilleDto(String devise, BigDecimal solde) {
    }

    public record MouvementDto(Long id, String devise, TypeMouvement type, BigDecimal montant, BigDecimal soldeApres,
                               Long offreId, String reference, String motif, Instant creeLe) {
        static MouvementDto from(MouvementPortefeuille m) {
            return new MouvementDto(m.getId(), m.getPortefeuille().getDevise(), m.getType(), m.getMontant(),
                    m.getSoldeApres(), m.getOffreId(), m.getReference(), m.getMotif(), m.getCreeLe());
        }
    }

    public record MonPortefeuilleDto(List<PortefeuilleDto> soldes, BigDecimal tauxCommission,
                                     PageDto<MouvementDto> mouvements) {
    }

    public record SoldeAdminDto(Long transporteurId, String transporteur, String telephone, String devise, BigDecimal solde) {
    }

    private final PortefeuilleRepository portefeuilles;
    private final MouvementRepository mouvements;
    private final UtilisateurRepository utilisateurs;
    private final NotificationService notifications;
    private final BigDecimal tauxCommission;

    public PortefeuilleService(PortefeuilleRepository portefeuilles, MouvementRepository mouvements,
                               UtilisateurRepository utilisateurs, NotificationService notifications,
                               @Value("${app.commission.taux:0}") BigDecimal tauxCommission) {
        this.portefeuilles = portefeuilles;
        this.mouvements = mouvements;
        this.utilisateurs = utilisateurs;
        this.notifications = notifications;
        this.tauxCommission = tauxCommission;
    }

    public BigDecimal tauxCommission() {
        return tauxCommission;
    }

    /** Commission due sur un prix (arrondie au centime). */
    public BigDecimal commission(BigDecimal prix) {
        return calculerCommission(prix, tauxCommission);
    }

    static BigDecimal calculerCommission(BigDecimal prix, BigDecimal tauxPourcent) {
        return prix.multiply(tauxPourcent).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }

    @Transactional(readOnly = true)
    public BigDecimal solde(Long transporteurId, String devise) {
        return portefeuilles.findByTransporteurIdAndDevise(transporteurId, devise)
                .map(Portefeuille::getSolde).orElse(BigDecimal.ZERO);
    }

    /** Avant d'envoyer une offre : le solde doit couvrir la commission qui serait due si elle est acceptée. */
    @Transactional(readOnly = true)
    public void verifierCouverture(Long transporteurId, BigDecimal prix, String devise) {
        BigDecimal due = commission(prix);
        if (due.signum() > 0 && solde(transporteurId, devise).compareTo(due) < 0) {
            throw new ApiException(HttpStatus.PAYMENT_REQUIRED, "SOLDE_INSUFFISANT",
                    "Solde insuffisant : rechargez votre portefeuille (" + due + " " + devise
                            + " de commission si l'offre est acceptée)");
        }
    }

    /** À la confirmation d'une offre. Le solde peut devenir négatif ; aucune nouvelle offre tant qu'il l'est. */
    public BigDecimal debiterCommission(Long transporteurId, BigDecimal prix, String devise, Long offreId) {
        BigDecimal due = commission(prix);
        if (due.signum() > 0) {
            mouvement(transporteurId, devise, TypeMouvement.COMMISSION, due.negate(), offreId, null, null, null);
        }
        return due;
    }

    public void rembourserCommission(Long transporteurId, BigDecimal montant, String devise, Long offreId) {
        if (montant != null && montant.signum() > 0) {
            mouvement(transporteurId, devise, TypeMouvement.REMBOURSEMENT, montant, offreId, null, null,
                    "Course annulée par le client");
        }
    }

    // ---------- Transporteur ----------

    @Transactional(readOnly = true)
    public MonPortefeuilleDto monPortefeuille(Long transporteurId, int page) {
        var soldes = portefeuilles.findByTransporteurIdOrderByDevise(transporteurId).stream()
                .map(p -> new PortefeuilleDto(p.getDevise(), p.getSolde())).toList();
        var resultat = mouvements.findByPortefeuilleTransporteurIdOrderByCreeLeDesc(transporteurId,
                PageRequest.of(Math.max(page, 0), 20));
        return new MonPortefeuilleDto(soldes, tauxCommission, new PageDto<>(
                resultat.getContent().stream().map(MouvementDto::from).toList(),
                resultat.getNumber(), resultat.getSize(), resultat.getTotalElements(), resultat.getTotalPages()));
    }

    // ---------- Administration ----------

    @Transactional(readOnly = true)
    public PageDto<SoldeAdminDto> soldes(int page) {
        var resultat = portefeuilles.findAllByOrderBySoldeAsc(PageRequest.of(Math.max(page, 0), 30));
        return new PageDto<>(resultat.getContent().stream().map(p -> {
            Utilisateur u = utilisateurs.findById(p.getTransporteurId()).orElseThrow();
            return new SoldeAdminDto(u.getId(), u.getPrenom() + " " + u.getNom(), u.getTelephone(), p.getDevise(), p.getSolde());
        }).toList(), resultat.getNumber(), resultat.getSize(), resultat.getTotalElements(), resultat.getTotalPages());
    }

    /**
     * Recharge (montant positif) ou ajustement (positif ou négatif, avec un motif) saisi par l'administrateur.
     * Un résultat négatif n'est accepté que si {@code soldeNegatifConfirme} est exactement le nouveau solde :
     * si un autre mouvement est passé entre-temps, l'administrateur doit confirmer le nouveau résultat.
     */
    public PortefeuilleDto crediter(Long transporteurId, TypeMouvement type, BigDecimal montant, String devise,
                                    String reference, String motif, BigDecimal soldeNegatifConfirme, Long adminId) {
        if (type != TypeMouvement.RECHARGE && type != TypeMouvement.AJUSTEMENT) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "TYPE_MOUVEMENT_INTERDIT", "Type de mouvement non autorisé");
        }
        BigDecimal arrondi = montant.setScale(2, RoundingMode.HALF_UP);
        if (arrondi.signum() == 0 || (type == TypeMouvement.RECHARGE && arrondi.signum() < 0)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "MONTANT_INVALIDE", "Montant invalide");
        }
        if (type == TypeMouvement.AJUSTEMENT && vide(motif) == null) {
            throw ApiException.champ("motif", "MOTIF_OBLIGATOIRE", "Le motif est obligatoire pour un ajustement");
        }
        Utilisateur u = utilisateurs.findById(transporteurId)
                .filter(x -> x.getRole() == Role.TRANSPORTEUR)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "TRANSPORTEUR_INTROUVABLE", "Transporteur introuvable"));
        Portefeuille p = verrouiller(u.getId(), devise.toUpperCase());
        BigDecimal nouveauSolde = p.getSolde().add(arrondi);
        if (nouveauSolde.signum() < 0
                && (soldeNegatifConfirme == null || soldeNegatifConfirme.compareTo(nouveauSolde) != 0)) {
            throw new ApiException(HttpStatus.CONFLICT, "CONFIRMATION_SOLDE_NEGATIF",
                    "Ce mouvement rend le solde négatif : confirmez le nouveau solde",
                    Map.of("transporteur", u.getPrenom() + " " + u.getNom(), "devise", p.getDevise(),
                            "soldeActuel", p.getSolde(), "montant", arrondi, "nouveauSolde", nouveauSolde));
        }
        enregistrer(p, type, arrondi, null, adminId, reference, motif);
        notifications.notifier(u.getId(), TypeNotification.SOLDE_MODIFIE,
                Map.of("montant", arrondi.toPlainString(), "devise", p.getDevise(), "solde", p.getSolde().toPlainString()),
                "/transporteur/portefeuille");
        return new PortefeuilleDto(p.getDevise(), p.getSolde());
    }

    private void mouvement(Long transporteurId, String devise, TypeMouvement type, BigDecimal montant,
                           Long offreId, Long auteurId, String reference, String motif) {
        enregistrer(verrouiller(transporteurId, devise), type, montant, offreId, auteurId, reference, motif);
    }

    /** Portefeuille verrouillé jusqu'à la fin de la transaction : les mouvements simultanés passent l'un après l'autre. */
    private Portefeuille verrouiller(Long transporteurId, String devise) {
        if (!portefeuilles.existsByTransporteurIdAndDevise(transporteurId, devise)) {
            portefeuilles.creerSiAbsent(transporteurId, devise);
        }
        return portefeuilles.verrouiller(transporteurId, devise).orElseThrow();
    }

    private void enregistrer(Portefeuille p, TypeMouvement type, BigDecimal montant, Long offreId, Long auteurId,
                             String reference, String motif) {
        p.setSolde(p.getSolde().add(montant));
        mouvements.save(new MouvementPortefeuille(p, type, montant, offreId, auteurId,
                vide(reference), vide(motif)));
    }

    private static String vide(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
