package tn.transigo.portefeuille;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

class CommissionTest {

    @Test
    void laCommissionEstUnPourcentageDuPrixArrondiAuCentime() {
        assertEquals(new BigDecimal("0.00"), PortefeuilleService.calculerCommission(new BigDecimal("450"), BigDecimal.ZERO));
        assertEquals(new BigDecimal("22.50"), PortefeuilleService.calculerCommission(new BigDecimal("450"), new BigDecimal("5")));
        assertEquals(new BigDecimal("3.33"), PortefeuilleService.calculerCommission(new BigDecimal("133.30"), new BigDecimal("2.5")));
    }
}
