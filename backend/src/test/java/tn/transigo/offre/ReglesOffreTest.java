package tn.transigo.offre;

import org.junit.jupiter.api.Test;
import tn.transigo.annonce.StatutAnnonce;
import tn.transigo.commun.exception.ApiException;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

class ReglesOffreTest {

    private static final LocalDate AUJOURDHUI = LocalDate.of(2026, 12, 23);

    @Test
    void laDateProposeeEstEntreAujourdhuiEtUneSemaineApresLaDemande() {
        LocalDate demandee = AUJOURDHUI.plusDays(2);
        assertDoesNotThrow(() -> ReglesOffre.verifierDate(AUJOURDHUI, demandee, AUJOURDHUI));
        assertDoesNotThrow(() -> ReglesOffre.verifierDate(demandee.plusDays(7), demandee, AUJOURDHUI));
        assertEquals("DATE_PASSEE", assertThrows(ApiException.class,
                () -> ReglesOffre.verifierDate(AUJOURDHUI.minusDays(1), demandee, AUJOURDHUI)).getCode());
        assertEquals("DATE_TROP_TARDIVE", assertThrows(ApiException.class,
                () -> ReglesOffre.verifierDate(demandee.plusDays(8), demandee, AUJOURDHUI)).getCode());
    }

    @Test
    void uneCourseConfirmeePeutEncoreEtreAnnuleeMaisPasUneCourseEnCours() {
        assertTrue(StatutAnnonce.CONFIRMEE.annulable());
        assertFalse(StatutAnnonce.EN_COURS.annulable());
        assertFalse(StatutAnnonce.LIVREE.annulable());
    }
}
