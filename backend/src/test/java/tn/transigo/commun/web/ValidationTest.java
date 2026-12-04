package tn.transigo.commun.web;

import org.junit.jupiter.api.Test;
import tn.transigo.commun.exception.ApiException;

import static org.junit.jupiter.api.Assertions.*;

class ValidationTest {

    // ---------- Téléphone ----------

    @Test
    void normaliseLesNumerosTunisiens() {
        assertEquals("+21622353574", Telephone.normaliser("22 353 574"));          // sans indicatif : Tunisie
        assertEquals("+21622353574", Telephone.normaliser("+216 22 353 574"));
        assertEquals("+21622353574", Telephone.normaliser("0021622353574"));
        assertEquals("+21698123456", Telephone.normaliser("+216 98.123.456"));
    }

    @Test
    void normaliseLesNumerosEuropeens() {
        assertEquals("+33612345678", Telephone.normaliser("+33 6 12 34 56 78"));    // France
        assertEquals("+393123456789", Telephone.normaliser("+39 312 345 6789"));    // Italie
        assertEquals("+4915123456789", Telephone.normaliser("0049 151 23456789"));  // Allemagne
    }

    @Test
    void refuseLesNumerosInvalidesOuFixes() {
        assertThrows(ApiException.class, () -> Telephone.normaliser("1234567"));
        assertThrows(ApiException.class, () -> Telephone.normaliser("abc"));
        assertNull(Telephone.normaliserOuNull("+33 1 42 68 53 00"));                // fixe à Paris : pas de SMS
    }

    @Test
    void retrouveLePaysEtMasqueLeNumero() {
        assertEquals("FR", Telephone.pays("+33612345678"));
        assertEquals("+33 ••• 678", Telephone.masquer("+33612345678"));
        assertEquals("+216 ••• 574", Telephone.masquer("+21622353574"));
    }

    // ---------- Identifiant fiscal ----------

    @Test
    void accepteLeMatriculeFiscalTunisien() {
        assertEquals("1234567A/A/M/000", IdentifiantFiscal.normaliser("1234567a/a/m/000", "TN", false));
        assertEquals("1234567A", IdentifiantFiscal.normaliser("1234567 A", "TN", false));
        assertThrows(ApiException.class, () -> IdentifiantFiscal.normaliser("123456A", "TN", false));
    }

    @Test
    void accepteLaTvaIntracommunautaire() {
        assertEquals("FR12345678901", IdentifiantFiscal.normaliser("FR 12 345 678 901", "FR", true));
        assertEquals("FR12345678901", IdentifiantFiscal.normaliser("12345678901", "FR", true));   // préfixe ajouté
        assertEquals("EL123456789", IdentifiantFiscal.normaliser("123456789", "GR", true));       // Grèce = EL
        assertThrows(ApiException.class, () -> IdentifiantFiscal.normaliser("FR1", "FR", true));
    }

    @Test
    void accepteLesAutresPays() {
        assertEquals("CHE123456789", IdentifiantFiscal.normaliser("CHE-123.456.789", "CH", false));
        assertThrows(ApiException.class, () -> IdentifiantFiscal.normaliser("", "CH", false));
    }
}
