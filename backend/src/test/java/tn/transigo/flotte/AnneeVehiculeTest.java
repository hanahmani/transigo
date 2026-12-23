package tn.transigo.flotte;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class AnneeVehiculeTest {

    @Test
    void lAnneeVaDe1970ALAnneeProchaine() {
        assertTrue(AnneeVehicule.Validateur.estValide(null, 2026));    // facultative
        assertTrue(AnneeVehicule.Validateur.estValide(1970, 2026));
        assertTrue(AnneeVehicule.Validateur.estValide(2027, 2026));
        assertFalse(AnneeVehicule.Validateur.estValide(1969, 2026));
        assertFalse(AnneeVehicule.Validateur.estValide(2028, 2026));
        assertFalse(AnneeVehicule.Validateur.estValide(2090, 2026));
        assertTrue(AnneeVehicule.Validateur.estValide(2028, 2027));    // la limite avance chaque année
    }
}
