package tn.transigo.admin;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.transigo.transporteur.DossierDtos.DossierDto;
import tn.transigo.transporteur.DossierDtos.PageDto;
import tn.transigo.transporteur.DossierDtos.RefusRequest;
import tn.transigo.transporteur.DossierDtos.TransporteurResumeDto;
import tn.transigo.utilisateur.StatutCompte;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminTransporteurService service;

    public AdminController(AdminTransporteurService service) {
        this.service = service;
    }

    /** Liste paginée des transporteurs par statut (par défaut : en attente de validation). */
    @GetMapping("/transporteurs")
    public PageDto<TransporteurResumeDto> transporteurs(
            @RequestParam(defaultValue = "EN_ATTENTE_VALIDATION") StatutCompte statut,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int taille) {
        return service.lister(statut, page, taille);
    }

    @GetMapping("/transporteurs/{id}")
    public DossierDto transporteur(@PathVariable Long id) {
        return service.detail(id);
    }

    @PutMapping("/transporteurs/{id}/valider")
    public DossierDto valider(@PathVariable Long id) {
        return service.valider(id);
    }

    @PutMapping("/transporteurs/{id}/refuser")
    public DossierDto refuser(@PathVariable Long id, @Valid @RequestBody RefusRequest req) {
        return service.refuser(id, req.motif());
    }
}
