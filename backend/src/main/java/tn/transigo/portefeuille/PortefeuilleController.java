package tn.transigo.portefeuille;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import tn.transigo.commun.web.Courant;
import tn.transigo.portefeuille.PortefeuilleService.MonPortefeuilleDto;
import tn.transigo.portefeuille.PortefeuilleService.PortefeuilleDto;
import tn.transigo.portefeuille.PortefeuilleService.SoldeAdminDto;
import tn.transigo.transporteur.DossierDtos.PageDto;

import java.math.BigDecimal;

@RestController
public class PortefeuilleController {

    public record CreditRequest(
            @NotNull TypeMouvement type,
            @NotNull @DecimalMin("-100000") @DecimalMax("100000") BigDecimal montant,
            @NotBlank @Size(min = 3, max = 3) String devise,
            @Size(max = 100) String reference,
            @Size(max = 255) String motif,
            /** Nouveau solde négatif que l'administrateur a vu et accepté ; absent tant qu'il n'a rien confirmé. */
            BigDecimal soldeNegatifConfirme
    ) {
    }

    public record TauxCommissionDto(BigDecimal taux) {
    }

    private final PortefeuilleService service;

    public PortefeuilleController(PortefeuilleService service) {
        this.service = service;
    }

    /** Taux de commission en vigueur (en %), affiché aux visiteurs sur l'accueil et l'inscription. */
    @GetMapping("/api/referentiel/commission")
    public TauxCommissionDto tauxCommission() {
        return new TauxCommissionDto(service.tauxCommission());
    }

    @GetMapping("/api/transporteur/portefeuille")
    @PreAuthorize("hasRole('TRANSPORTEUR')")
    public MonPortefeuilleDto monPortefeuille(@RequestParam(defaultValue = "0") int page,
                                              @AuthenticationPrincipal UserDetails user) {
        return service.monPortefeuille(Courant.id(user), page);
    }

    @GetMapping("/api/admin/portefeuilles")
    @PreAuthorize("hasRole('ADMIN')")
    public PageDto<SoldeAdminDto> soldes(@RequestParam(defaultValue = "0") int page) {
        return service.soldes(page);
    }

    @GetMapping("/api/admin/portefeuilles/{transporteurId}")
    @PreAuthorize("hasRole('ADMIN')")
    public MonPortefeuilleDto portefeuille(@PathVariable Long transporteurId, @RequestParam(defaultValue = "0") int page) {
        return service.monPortefeuille(transporteurId, page);
    }

    @PostMapping("/api/admin/portefeuilles/{transporteurId}/mouvements")
    @PreAuthorize("hasRole('ADMIN')")
    public PortefeuilleDto crediter(@PathVariable Long transporteurId, @Valid @RequestBody CreditRequest req,
                                    @AuthenticationPrincipal UserDetails user) {
        return service.crediter(transporteurId, req.type(), req.montant(), req.devise(), req.reference(), req.motif(),
                req.soldeNegatifConfirme(), Courant.id(user));
    }
}
