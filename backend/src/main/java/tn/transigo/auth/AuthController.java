package tn.transigo.auth;

import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.transigo.auth.dto.AuthResponse;
import tn.transigo.auth.dto.ConnexionRequest;
import tn.transigo.auth.dto.InscriptionRequest;
import tn.transigo.auth.refresh.RefreshCookie;
import tn.transigo.commun.exception.ApiException;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final RefreshCookie refreshCookie;

    public AuthController(AuthService authService, RefreshCookie refreshCookie) {
        this.authService = authService;
        this.refreshCookie = refreshCookie;
    }

    @PostMapping("/inscription")
    public ResponseEntity<AuthResponse> inscription(@Valid @RequestBody InscriptionRequest request) {
        return repondre(HttpStatus.CREATED, authService.inscrire(request));
    }

    @PostMapping("/connexion")
    public ResponseEntity<AuthResponse> connexion(@Valid @RequestBody ConnexionRequest request) {
        return repondre(HttpStatus.OK, authService.connecter(request));
    }

    /** Lit le refresh token dans le cookie et renvoie un nouveau JWT d'accès (+ nouveau cookie). */
    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(@CookieValue(name = RefreshCookie.NOM, required = false) String refreshToken) {
        try {
            return repondre(HttpStatus.OK, authService.rafraichir(refreshToken));
        } catch (ApiException e) {
            return ResponseEntity.status(e.getStatus())
                    .header(HttpHeaders.SET_COOKIE, refreshCookie.supprimer())
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/deconnexion")
    public ResponseEntity<Void> deconnexion(@CookieValue(name = RefreshCookie.NOM, required = false) String refreshToken) {
        authService.deconnecter(refreshToken);
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, refreshCookie.supprimer())
                .build();
    }

    private ResponseEntity<AuthResponse> repondre(HttpStatus status, AuthService.Session session) {
        ResponseEntity.BodyBuilder builder = ResponseEntity.status(status);
        if (session.refreshToken() != null) {
            builder.header(HttpHeaders.SET_COOKIE, refreshCookie.creer(session.refreshToken()));
        }
        return builder.body(session.reponse());
    }
}
