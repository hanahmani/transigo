package tn.transigo.portefeuille;

import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class CommissionTest {

    @Test
    void laCommissionEstUnPourcentageDuPrixArrondiAuCentime() {
        assertEquals(new BigDecimal("0.00"), PortefeuilleService.calculerCommission(new BigDecimal("450"), BigDecimal.ZERO));
        assertEquals(new BigDecimal("22.50"), PortefeuilleService.calculerCommission(new BigDecimal("450"), new BigDecimal("5")));
        assertEquals(new BigDecimal("3.33"), PortefeuilleService.calculerCommission(new BigDecimal("133.30"), new BigDecimal("2.5")));
    }

    @Test
    void enEurosLaCommissionEstArrondieADeuxDecimales() {
        assertEquals(new BigDecimal("1.23"), PortefeuilleService.calculerCommission(new BigDecimal("12.34"), BigDecimal.TEN));
        assertEquals(new BigDecimal("1.24"), PortefeuilleService.calculerCommission(new BigDecimal("12.35"), BigDecimal.TEN));
    }

    /** PROBLÈME CONNU : toutes les devises sont arrondies à 2 décimales ; prix, soldes et mouvements aussi, dans la base. */
    @Test
    @Disabled("En attente de l'accord de l'équipe : passer les montants en dinars à 3 décimales demande une migration")
    void enDinarsLaCommissionEstArrondieAuMillime() {
        assertEquals(new BigDecimal("1.235"), PortefeuilleService.calculerCommission(new BigDecimal("12.35"), BigDecimal.TEN));
    }

    /** 10 % seulement avec « mvn spring-boot:run » ; 0 % dans le .jar et l'image Docker. */
    @Test
    void leTauxDeTestNeConcerneQueLeDeveloppement() throws IOException {
        assertTrue(lire("application.yml").contains("taux: ${COMMISSION_TAUX:0}"));
        assertTrue(lire("application-dev.yml").contains("taux: ${COMMISSION_TAUX:10}"));
        assertFalse(lire("application.yml").contains("active:"));
    }

    private static String lire(String fichier) throws IOException {
        return Files.readString(Path.of("src/main/resources", fichier));
    }
}
