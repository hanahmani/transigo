package tn.transigo.portefeuille;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.notification.NotificationService;
import tn.transigo.offre.OffreRepository;
import tn.transigo.utilisateur.Role;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Recharges et ajustements saisis par l'administrateur, pour un transporteur dont le solde est de 90 DT. */
class MouvementAdminTest {

    private final PortefeuilleRepository portefeuilles = mock(PortefeuilleRepository.class);
    private final MouvementRepository mouvements = mock(MouvementRepository.class);
    private final Portefeuille portefeuille = new Portefeuille(7L, "TND");
    private PortefeuilleService service;

    @BeforeEach
    void preparer() {
        portefeuille.setSolde(new BigDecimal("90.00"));
        Utilisateur transporteur = mock(Utilisateur.class);
        when(transporteur.getId()).thenReturn(7L);
        when(transporteur.getRole()).thenReturn(Role.TRANSPORTEUR);
        when(transporteur.getPrenom()).thenReturn("Test");
        when(transporteur.getNom()).thenReturn("Transporteur");
        UtilisateurRepository utilisateurs = mock(UtilisateurRepository.class);
        when(utilisateurs.findById(7L)).thenReturn(Optional.of(transporteur));
        when(utilisateurs.findById(999L)).thenReturn(Optional.empty());
        when(portefeuilles.existsByTransporteurIdAndDevise(7L, "TND")).thenReturn(true);
        when(portefeuilles.verrouiller(7L, "TND")).thenReturn(Optional.of(portefeuille));
        service = new PortefeuilleService(portefeuilles, mouvements, utilisateurs, mock(NotificationService.class),
                mock(OffreRepository.class), BigDecimal.ZERO);
    }

    private BigDecimal crediter(TypeMouvement type, String montant, String motif, String confirme) {
        return service.crediter(7L, type, new BigDecimal(montant), "TND", null, motif,
                confirme == null ? null : new BigDecimal(confirme), 1L).solde();
    }

    private void refuse(String code, TypeMouvement type, String montant, String motif, String confirme) {
        BigDecimal avant = portefeuille.getSolde();
        assertEquals(code, assertThrows(ApiException.class, () -> crediter(type, montant, motif, confirme)).getCode());
        assertEquals(avant, portefeuille.getSolde());
        verify(mouvements, never()).save(any());
    }

    @Test
    void unAjustementSansMotifEstRefuse() {
        refuse("MOTIF_OBLIGATOIRE", TypeMouvement.AJUSTEMENT, "-10", null, null);
        refuse("MOTIF_OBLIGATOIRE", TypeMouvement.AJUSTEMENT, "-10", "   ", null);
        ApiException e = assertThrows(ApiException.class, () -> crediter(TypeMouvement.AJUSTEMENT, "10", "", null));
        assertEquals(400, e.getStatus().value());
        assertTrue(e.getErreurs().containsKey("motif"));
    }

    @Test
    void leMotifResteFacultatifPourUneRecharge() {
        assertEquals(new BigDecimal("140.00"), crediter(TypeMouvement.RECHARGE, "50", null, null));
    }

    @Test
    void leMotifEstEnregistreSansEspacesInutiles() {
        assertEquals(new BigDecimal("80.00"), crediter(TypeMouvement.AJUSTEMENT, "-10", "  Erreur de saisie ", null));
        ArgumentCaptor<MouvementPortefeuille> m = ArgumentCaptor.forClass(MouvementPortefeuille.class);
        verify(mouvements).save(m.capture());
        assertEquals("Erreur de saisie", m.getValue().getMotif());
    }

    @Test
    void unSoldeNegatifExigeUneConfirmation() {
        refuse("CONFIRMATION_SOLDE_NEGATIF", TypeMouvement.AJUSTEMENT, "-500", "Correction", null);
        ApiException e = assertThrows(ApiException.class, () -> crediter(TypeMouvement.AJUSTEMENT, "-500", "Correction", null));
        assertEquals(409, e.getStatus().value());
        assertEquals(Map.of("transporteur", "Test Transporteur", "devise", "TND", "soldeActuel", new BigDecimal("90.00"),
                "montant", new BigDecimal("-500.00"), "nouveauSolde", new BigDecimal("-410.00")), e.getDetails());
        assertEquals(new BigDecimal("-410.00"), crediter(TypeMouvement.AJUSTEMENT, "-500", "Correction", "-410"));
    }

    @Test
    void laConfirmationNeVautQuePourLeSoldeAffiche() {
        portefeuille.setSolde(new BigDecimal("40.00")); // un autre mouvement est passé avant la confirmation
        refuse("CONFIRMATION_SOLDE_NEGATIF", TypeMouvement.AJUSTEMENT, "-500", "Correction", "-410");
    }

    @Test
    void arriverAZeroNeDemandePasDeConfirmation() {
        assertEquals(new BigDecimal("0.00"), crediter(TypeMouvement.AJUSTEMENT, "-90", "Clôture", null));
    }

    @Test
    void lesReglesExistantesSontConservees() {
        refuse("MONTANT_INVALIDE", TypeMouvement.RECHARGE, "-5", null, null);
        refuse("MONTANT_INVALIDE", TypeMouvement.AJUSTEMENT, "0", "Test", null);
        refuse("TYPE_MOUVEMENT_INTERDIT", TypeMouvement.COMMISSION, "5", "Test", null);
        assertEquals("TRANSPORTEUR_INTROUVABLE", assertThrows(ApiException.class, () -> service.crediter(999L,
                TypeMouvement.RECHARGE, BigDecimal.TEN, "TND", null, null, null, 1L)).getCode());
    }

    @Test
    void leSoldeEstToujoursLuAvecLeVerrou() {
        when(portefeuilles.existsByTransporteurIdAndDevise(7L, "TND")).thenReturn(false);
        crediter(TypeMouvement.RECHARGE, "50", null, null);
        var ordre = inOrder(portefeuilles);
        ordre.verify(portefeuilles).creerSiAbsent(7L, "TND");
        ordre.verify(portefeuilles).verrouiller(7L, "TND");
        verify(portefeuilles, never()).findByTransporteurIdAndDevise(any(), any());
    }

    @Test
    void lesAnciensMouvementsSansMotifRestentLisibles() {
        var ancien = new MouvementPortefeuille(portefeuille, TypeMouvement.AJUSTEMENT, new BigDecimal("-10"), null, 1L, null, null);
        assertNull(PortefeuilleService.MouvementDto.from(ancien).motif());
    }
}
