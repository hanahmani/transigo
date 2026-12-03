package tn.transigo.auth.refresh;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Le refresh token voyage dans un cookie HttpOnly : le JavaScript du navigateur ne peut pas le lire,
 * ce qui le protège en cas de faille XSS. Il n'est envoyé qu'aux routes /api/auth.
 */
@Component
public class RefreshCookie {

    public static final String NOM = "transigo_refresh";
    private static final String CHEMIN = "/api/auth";

    private final boolean secure;
    private final Duration duree;

    public RefreshCookie(@Value("${app.jwt.refresh-cookie-secure}") boolean secure,
                         @Value("${app.jwt.refresh-expiration-days}") long jours) {
        this.secure = secure;
        this.duree = Duration.ofDays(jours);
    }

    public String creer(String valeur) {
        return ResponseCookie.from(NOM, valeur)
                .httpOnly(true)
                .secure(secure)          // true en production (HTTPS obligatoire)
                .sameSite("Strict")
                .path(CHEMIN)
                .maxAge(duree)
                .build()
                .toString();
    }

    public String supprimer() {
        return ResponseCookie.from(NOM, "")
                .httpOnly(true)
                .secure(secure)
                .sameSite("Strict")
                .path(CHEMIN)
                .maxAge(0)
                .build()
                .toString();
    }
}
