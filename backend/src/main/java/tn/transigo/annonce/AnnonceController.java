package tn.transigo.annonce;

import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import tn.transigo.annonce.AnnonceService.FiltresFil;
import tn.transigo.annonce.AnnonceService.Onglet;
import tn.transigo.annonce.dto.AnnonceDtos.AnnonceDto;
import tn.transigo.annonce.dto.AnnonceDtos.AnnonceRequest;
import tn.transigo.annonce.dto.AnnonceDtos.FilInfoDto;
import tn.transigo.commun.web.Courant;
import tn.transigo.referentiel.Activite;
import tn.transigo.transporteur.DossierDtos.PageDto;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Annonces côté client (publier, suivre, annuler) et côté transporteur (fil des annonces compatibles). */
@RestController
public class AnnonceController {

    private final AnnonceService service;

    public AnnonceController(AnnonceService service) {
        this.service = service;
    }

    // ---------- Client ----------

    @PostMapping("/api/client/annonces")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CLIENT') and hasAuthority('COMPTE_ACTIF')")
    public AnnonceDto publier(@Valid @RequestBody AnnonceRequest req, @AuthenticationPrincipal UserDetails user) {
        return service.publier(req, Courant.id(user));
    }

    @GetMapping("/api/client/annonces")
    @PreAuthorize("hasRole('CLIENT')")
    public PageDto<AnnonceDto> mesAnnonces(@RequestParam(defaultValue = "OUVERTES") Onglet onglet,
                                           @RequestParam(defaultValue = "0") int page,
                                           @AuthenticationPrincipal UserDetails user) {
        return service.mesAnnonces(Courant.id(user), onglet, page);
    }

    @GetMapping("/api/client/annonces/{id}")
    @PreAuthorize("hasRole('CLIENT')")
    public AnnonceDto detailClient(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        return service.detailClient(id, Courant.id(user));
    }

    @PatchMapping("/api/client/annonces/{id}/annuler")
    @PreAuthorize("hasRole('CLIENT')")
    public AnnonceDto annuler(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        return service.annuler(id, Courant.id(user));
    }

    // ---------- Transporteur (compte validé) ----------

    @GetMapping("/api/transporteur/annonces/info")
    @PreAuthorize("hasRole('TRANSPORTEUR') and hasAuthority('COMPTE_ACTIF')")
    public FilInfoDto infoFil(@AuthenticationPrincipal UserDetails user) {
        return service.infoFil(Courant.id(user));
    }

    @GetMapping("/api/transporteur/annonces")
    @PreAuthorize("hasRole('TRANSPORTEUR') and hasAuthority('COMPTE_ACTIF')")
    public PageDto<AnnonceDto> fil(@RequestParam(required = false) Activite activite,
                                   @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateMax,
                                   @RequestParam(required = false) BigDecimal distanceMax,
                                   @RequestParam(defaultValue = "0") int page,
                                   @AuthenticationPrincipal UserDetails user) {
        return service.fil(Courant.id(user), new FiltresFil(activite, dateMax, distanceMax), page);
    }

    @GetMapping("/api/transporteur/annonces/{id}")
    @PreAuthorize("hasRole('TRANSPORTEUR') and hasAuthority('COMPTE_ACTIF')")
    public AnnonceDto detailTransporteur(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        return service.detailTransporteur(id, Courant.id(user));
    }

    // ---------- Administration (modération) ----------

    public record RetraitRequest(@jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 500) String motif) {
    }

    @GetMapping("/api/admin/annonces")
    @PreAuthorize("hasRole('ADMIN')")
    public PageDto<AnnonceDto> rechercher(@RequestParam(required = false) StatutAnnonce statut,
                                          @RequestParam(required = false) Activite activite,
                                          @RequestParam(defaultValue = "0") int page) {
        return service.rechercher(statut, activite, page);
    }

    @PatchMapping("/api/admin/annonces/{id}/retirer")
    @PreAuthorize("hasRole('ADMIN')")
    public AnnonceDto retirer(@PathVariable Long id, @Valid @RequestBody RetraitRequest req) {
        return service.retirer(id, req.motif());
    }
}
