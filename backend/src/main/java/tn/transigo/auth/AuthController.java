package tn.transigo.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.transigo.auth.dto.AuthDtos.*;
import tn.transigo.auth.dto.AuthResponse;
import tn.transigo.auth.refresh.RefreshCookie;
import tn.transigo.commun.exception.ApiException;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final InscriptionService inscriptionService;
    private final MotDePasseService motDePasseService;
    private final RefreshCookie refreshCookie;

    public AuthController(AuthService authService, InscriptionService inscriptionService,
                          MotDePasseService motDePasseService, RefreshCookie refreshCookie) {
        this.authService = authService;
        this.inscriptionService = inscriptionService;
        this.motDePasseService = motDePasseService;
        this.refreshCookie = refreshCookie;
    }

    // ---------- Inscription ----------

    @PostMapping("/inscription/client")
    @ResponseStatus(HttpStatus.CREATED)
    public CodeEnvoyeReponse inscriptionClient(@Valid @RequestBody InscriptionClientRequest req,
                                               HttpServletRequest http) {
        return inscriptionService.inscrireClient(req, http.getRemoteAddr());
    }

    @PostMapping("/inscription/transporteur")
    @ResponseStatus(HttpStatus.CREATED)
    public CodeEnvoyeReponse inscriptionTransporteur(@Valid @RequestBody InscriptionTransporteurRequest req,
                                                     HttpServletRequest http) {
        return inscriptionService.inscrireTransporteur(req, http.getRemoteAddr());
    }

    @PostMapping("/inscription/renvoyer-code")
    public CodeEnvoyeReponse renvoyerCode(@Valid @RequestBody TelephoneRequest req, HttpServletRequest http) {
        return inscriptionService.renvoyerCode(req.telephone(), http.getRemoteAddr());
    }

    @PostMapping("/inscription/verifier")
    public ResponseEntity<AuthResponse> verifier(@Valid @RequestBody VerificationRequest req) {
        return repondre(inscriptionService.verifier(req));
    }

    // ---------- Connexion ----------

    @PostMapping("/connexion")
    public ResponseEntity<AuthResponse> connexion(@Valid @RequestBody ConnexionRequest req) {
        return repondre(authService.connecter(req));
    }

    /** Lit le refresh token dans le cookie et renvoie un nouveau JWT d'accès (+ nouveau cookie). */
    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(@CookieValue(name = RefreshCookie.NOM, required = false) String refreshToken) {
        try {
            return repondre(authService.rafraichir(refreshToken));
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

    // ---------- Mot de passe oublié ----------

    @PostMapping("/mot-de-passe/demande")
    public CodeEnvoyeReponse demandeMotDePasse(@Valid @RequestBody TelephoneRequest req, HttpServletRequest http) {
        return motDePasseService.demander(req.telephone(), http.getRemoteAddr());
    }

    @PostMapping("/mot-de-passe/reinitialiser")
    public Map<String, String> reinitialiser(@Valid @RequestBody ReinitialisationRequest req) {
        motDePasseService.reinitialiser(req);
        return Map.of("message", "Mot de passe modifié. Vous pouvez vous connecter.");
    }

    private ResponseEntity<AuthResponse> repondre(AuthService.Session session) {
        ResponseEntity.BodyBuilder builder = ResponseEntity.ok();
        if (session.refreshToken() != null) {
            builder.header(HttpHeaders.SET_COOKIE, refreshCookie.creer(session.refreshToken()));
        }
        return builder.body(session.reponse());
    }
}
