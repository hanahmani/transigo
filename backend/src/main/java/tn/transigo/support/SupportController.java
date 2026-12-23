package tn.transigo.support;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import tn.transigo.commun.web.Courant;
import tn.transigo.support.SupportService.MessageDto;
import tn.transigo.transporteur.DossierDtos.PageDto;

@RestController
public class SupportController {

    public record ContactRequest(
            @Size(max = 120) String nom,
            @Size(max = 150) String contact,
            @NotNull SujetMessage sujet,
            @NotBlank @Size(min = 10, max = 2000) String message,
            /** Champ invisible pour les humains : rempli, c'est un robot. */
            String site
    ) {
    }

    public record TraitementRequest(@Size(max = 1000) String note) {
    }

    private final SupportService service;

    public SupportController(SupportService service) {
        this.service = service;
    }

    /** Formulaire de contact, ouvert aux visiteurs ; un utilisateur connecté est reconnu par son jeton. */
    @PostMapping("/api/public/contact")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void contacter(@Valid @RequestBody ContactRequest req, @AuthenticationPrincipal UserDetails user) {
        if (req.site() != null && !req.site().isBlank()) {
            return;     // robot : on ne dit rien
        }
        service.envoyer(new SupportService.MessageRequest(req.nom(), req.contact(), req.sujet(), req.message()),
                user == null ? null : Courant.id(user));
    }

    @GetMapping("/api/admin/support")
    @PreAuthorize("hasRole('ADMIN')")
    public PageDto<MessageDto> lister(@RequestParam(defaultValue = "NOUVEAU") MessageSupport.Statut statut,
                                      @RequestParam(defaultValue = "0") int page) {
        return service.lister(statut, page);
    }

    @PatchMapping("/api/admin/support/{id}/traiter")
    @PreAuthorize("hasRole('ADMIN')")
    public MessageDto traiter(@PathVariable Long id, @Valid @RequestBody TraitementRequest req) {
        return service.traiter(id, req.note());
    }
}
