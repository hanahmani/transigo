package tn.transigo.utilisateur;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.commun.web.Courant;
import tn.transigo.utilisateur.dto.UtilisateurDto;

@RestController
@RequestMapping("/api/utilisateurs")
public class UtilisateurController {

    private final UtilisateurRepository repository;

    public UtilisateurController(UtilisateurRepository repository) {
        this.repository = repository;
    }

    /** Profil de l'utilisateur connecté. */
    @GetMapping("/moi")
    public UtilisateurDto moi(@AuthenticationPrincipal UserDetails user) {
        return repository.findById(Courant.id(user))
                .map(UtilisateurDto::from)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
    }
}
