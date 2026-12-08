package tn.transigo.commun.web;

import org.junit.jupiter.api.Test;
import tn.transigo.commun.exception.ApiException;

import static org.junit.jupiter.api.Assertions.*;

class ImmatriculationTest {

    @Test
    void normaliseLesPlaquesTunisiennes() {
        assertEquals("123 TU 4567", Immatriculation.normaliser("  123  tu   4567 ", "TN"));
        assertEquals("123 TU 4567", Immatriculation.normaliser("123TU4567", "TN"));
        assertEquals("45 TU 12", Immatriculation.normaliser("45 تونس 12", "TN"));
        assertEquals("RS 123456", Immatriculation.normaliser("rs123456", "TN"));
    }

    @Test
    void normaliseLesPlaquesEuropeennes() {
        assertEquals("AB-123-CD", Immatriculation.normaliser("ab 123 cd", "FR"));
        assertEquals("AB-123-CD", Immatriculation.normaliser("AB123CD", "FR"));
        assertEquals("AB 123 CD", Immatriculation.normaliser("ab123cd", "IT"));
        assertEquals("1234 BCD", Immatriculation.normaliser("1234-bcd", "ES"));
        assertEquals("B-AB 1234", Immatriculation.normaliser("b-ab 1234", "DE"));   // format générique
    }

    @Test
    void refuseUnePlaqueQuiNeCorrespondPasAuPays() {
        var e = assertThrows(ApiException.class, () -> Immatriculation.normaliser("AB-123-CD", "TN"));
        assertEquals("IMMATRICULATION_INVALIDE", e.getCode());
        assertThrows(ApiException.class, () -> Immatriculation.normaliser("123 TU 4567", "FR"));
        assertThrows(ApiException.class, () -> Immatriculation.normaliser("1234 AEI", "ES"));   // voyelles interdites
        assertThrows(ApiException.class, () -> Immatriculation.normaliser("", "DE"));
        assertThrows(ApiException.class, () -> Immatriculation.normaliser(null, "TN"));
    }
}
