package tn.transigo.compte;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import tn.transigo.auth.refresh.RefreshCookie;
import tn.transigo.commun.web.Courant;

/** Actions de l'utilisateur sur son propre compte. */
@RestController
@RequestMapping("/api/moi")
public class CompteController {

    public record SuppressionRequest(@NotBlank String motDePasse) {
    }

    private final CompteService service;
    private final RefreshCookie refreshCookie;

    public CompteController(CompteService service, RefreshCookie refreshCookie) {
        this.service = service;
        this.refreshCookie = refreshCookie;
    }

    @PostMapping("/suppression")
    public ResponseEntity<Void> supprimer(@Valid @RequestBody SuppressionRequest req, @AuthenticationPrincipal UserDetails user) {
        service.supprimer(Courant.id(user), req.motDePasse());
        // Le cookie de session (refresh token) est effacé côté navigateur
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, refreshCookie.supprimer()).build();
    }
}
