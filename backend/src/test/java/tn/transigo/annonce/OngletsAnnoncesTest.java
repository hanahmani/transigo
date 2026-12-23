package tn.transigo.annonce;

import org.junit.jupiter.api.Test;
import tn.transigo.annonce.AnnonceService.Onglet;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class OngletsAnnoncesTest {

    @Test
    void uneCourseLivreeResteDansConfirmeesJusquASaCloture() {
        assertTrue(Onglet.CONFIRMEES.statuts.contains(StatutAnnonce.LIVREE));
        assertEquals(Set.of(StatutAnnonce.LIVREE), Onglet.A_CLOTURER.statuts);
        assertEquals(Set.of(StatutAnnonce.CLOTUREE), Onglet.TERMINEES.statuts);
    }
}
