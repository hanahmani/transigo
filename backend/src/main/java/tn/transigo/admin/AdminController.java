package tn.transigo.admin;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.utilisateur.Role;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;
import tn.transigo.utilisateur.dto.UtilisateurDto;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UtilisateurRepository repository;

    public AdminController(UtilisateurRepository repository) {
        this.repository = repository;
    }

    /** Transporteurs inscrits qui attendent la validation de leur compte. */
    @GetMapping("/transporteurs/en-attente")
    public List<UtilisateurDto> transporteursEnAttente() {
        return repository.findByRoleAndActifFalseOrderByCreeLeAsc(Role.TRANSPORTEUR)
                .stream()
                .map(UtilisateurDto::from)
                .toList();
    }

    @PutMapping("/utilisateurs/{id}/valider")
    public UtilisateurDto valider(@PathVariable Long id) {
        Utilisateur u = repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
        u.setActif(true);
        return UtilisateurDto.from(repository.save(u));
    }
}
