package tn.transigo.auth.security;

import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.Test;
import tn.transigo.utilisateur.Role;
import tn.transigo.utilisateur.Utilisateur;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private final JwtService service =
            new JwtService("cle-de-test-suffisamment-longue-pour-hs256", 60_000);

    @Test
    void genereUnTokenLisible() {
        Utilisateur u = new Utilisateur();
        u.setId(1L);
        u.setEmail("client@transigo.tn");
        u.setRole(Role.CLIENT);

        String token = service.generer(u);

        assertEquals("client@transigo.tn", service.extraireEmail(token));
    }

    @Test
    void refuseUnTokenFalsifie() {
        Utilisateur u = new Utilisateur();
        u.setEmail("client@transigo.tn");
        u.setRole(Role.CLIENT);
        String token = service.generer(u) + "x";

        assertThrows(JwtException.class, () -> service.extraireEmail(token));
    }

    @Test
    void refuseUneCleTropCourte() {
        assertThrows(IllegalStateException.class, () -> new JwtService("trop-courte", 1000));
    }
}
