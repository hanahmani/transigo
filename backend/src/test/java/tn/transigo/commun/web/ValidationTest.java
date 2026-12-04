package tn.transigo.commun.web;

import org.junit.jupiter.api.Test;
import tn.transigo.commun.exception.ApiException;

import static org.junit.jupiter.api.Assertions.*;

class ValidationTest {

    @Test
    void normaliseLesNumerosTunisiens() {
        assertEquals("+21622353574", Telephone.normaliser("22 353 574"));
        assertEquals("+21622353574", Telephone.normaliser("+216 22 353 574"));
        assertEquals("+21622353574", Telephone.normaliser("0021622353574"));
        assertEquals("+21698123456", Telephone.normaliser("98.123.456"));
    }

    @Test
    void refuseLesNumerosInvalides() {
        assertThrows(ApiException.class, () -> Telephone.normaliser("1234567"));
        assertThrows(ApiException.class, () -> Telephone.normaliser("12345678"));   // ne commence pas par 2 à 9
        assertThrows(ApiException.class, () -> Telephone.normaliser("abc"));
        assertNull(Telephone.normaliserOuNull("+33612345678"));
    }

    @Test
    void masqueLeNumero() {
        assertEquals("+216 •• ••• 574", Telephone.masquer("+21622353574"));
    }

    @Test
    void accepteLesFormatsDeMatriculeFiscal() {
        assertEquals("1234567A/A/M/000", MatriculeFiscal.normaliser("1234567a/a/m/000"));
        assertEquals("1234567A", MatriculeFiscal.normaliser("1234567 A"));
        assertEquals("1234567/AAM000", MatriculeFiscal.normaliser("1234567/AAM000"));
    }

    @Test
    void refuseUnMatriculeFiscalInvalide() {
        assertThrows(ApiException.class, () -> MatriculeFiscal.normaliser("123456A"));
        assertThrows(ApiException.class, () -> MatriculeFiscal.normaliser("1234567A/X/M/000"));
        assertThrows(ApiException.class, () -> MatriculeFiscal.normaliser(null));
    }
}
