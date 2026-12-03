package tn.transigo.auth.refresh;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class RefreshTokenServiceTest {

    @Test
    void leHachageEstStableEtFaitSoixanteQuatreCaracteres() {
        String h1 = RefreshTokenService.hacher("mon-token");
        String h2 = RefreshTokenService.hacher("mon-token");

        assertEquals(h1, h2);
        assertEquals(64, h1.length());
        assertNotEquals(h1, RefreshTokenService.hacher("autre-token"));
    }
}
