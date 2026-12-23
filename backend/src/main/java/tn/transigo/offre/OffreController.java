package tn.transigo.offre;

import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import tn.transigo.commun.web.Courant;
import tn.transigo.offre.OffreService.Onglet;
import tn.transigo.offre.dto.OffreDtos.MonOffreDto;
import tn.transigo.offre.dto.OffreDtos.OccupationDto;
import tn.transigo.offre.dto.OffreDtos.OffreDto;
import tn.transigo.offre.dto.OffreDtos.OffreRequest;
import tn.transigo.transporteur.DossierDtos.PageDto;

import java.util.List;

@RestController
public class OffreController {

    private final OffreService service;

    public OffreController(OffreService service) {
        this.service = service;
    }

    // ---------- Transporteur (compte validé) ----------

    @PutMapping("/api/transporteur/annonces/{annonceId}/offre")
    @PreAuthorize("hasRole('TRANSPORTEUR') and hasAuthority('COMPTE_ACTIF')")
    public OffreDto envoyer(@PathVariable Long annonceId, @Valid @RequestBody OffreRequest req,
                            @AuthenticationPrincipal UserDetails user) {
        return service.envoyer(annonceId, req, Courant.id(user));
    }

    /** Offre du transporteur sur cette annonce (204 s'il n'en a pas). */
    @GetMapping("/api/transporteur/annonces/{annonceId}/offre")
    @PreAuthorize("hasRole('TRANSPORTEUR') and hasAuthority('COMPTE_ACTIF')")
    public org.springframework.http.ResponseEntity<OffreDto> monOffre(@PathVariable Long annonceId,
                                                                     @AuthenticationPrincipal UserDetails user) {
        OffreDto o = service.monOffre(annonceId, Courant.id(user));
        return o == null ? org.springframework.http.ResponseEntity.noContent().build() : org.springframework.http.ResponseEntity.ok(o);
    }

    @GetMapping("/api/transporteur/offres")
    @PreAuthorize("hasRole('TRANSPORTEUR') and hasAuthority('COMPTE_ACTIF')")
    public PageDto<MonOffreDto> mesOffres(@RequestParam(defaultValue = "EN_ATTENTE") Onglet onglet,
                                          @RequestParam(defaultValue = "0") int page,
                                          @AuthenticationPrincipal UserDetails user) {
        return service.mesOffres(Courant.id(user), onglet, page);
    }

    @GetMapping("/api/transporteur/offres/occupations")
    @PreAuthorize("hasRole('TRANSPORTEUR') and hasAuthority('COMPTE_ACTIF')")
    public List<OccupationDto> occupations(@AuthenticationPrincipal UserDetails user) {
        return service.occupations(Courant.id(user));
    }

    @PatchMapping("/api/transporteur/offres/{id}/retirer")
    @PreAuthorize("hasRole('TRANSPORTEUR') and hasAuthority('COMPTE_ACTIF')")
    public void retirer(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        service.retirer(id, Courant.id(user));
    }

    @PatchMapping("/api/transporteur/offres/{id}/demarrer")
    @PreAuthorize("hasRole('TRANSPORTEUR') and hasAuthority('COMPTE_ACTIF')")
    public void demarrer(@PathVariable Long id, @RequestParam(defaultValue = "false") boolean departAnticipeConfirme,
                         @AuthenticationPrincipal UserDetails user) {
        service.demarrer(id, Courant.id(user), departAnticipeConfirme);
    }

    @PatchMapping("/api/transporteur/offres/{id}/livrer")
    @PreAuthorize("hasRole('TRANSPORTEUR') and hasAuthority('COMPTE_ACTIF')")
    public void livrer(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        service.livrer(id, Courant.id(user));
    }

    // ---------- Client ----------

    @GetMapping("/api/client/annonces/{annonceId}/offres")
    @PreAuthorize("hasRole('CLIENT')")
    public List<OffreDto> offres(@PathVariable Long annonceId, @AuthenticationPrincipal UserDetails user) {
        return service.offresDeLAnnonce(annonceId, Courant.id(user));
    }

    @PatchMapping("/api/client/offres/{id}/accepter")
    @PreAuthorize("hasRole('CLIENT') and hasAuthority('COMPTE_ACTIF')")
    public OffreDto accepter(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        return service.accepter(id, Courant.id(user));
    }

    @PatchMapping("/api/client/annonces/{annonceId}/cloturer")
    @PreAuthorize("hasRole('CLIENT')")
    public void cloturer(@PathVariable Long annonceId, @AuthenticationPrincipal UserDetails user) {
        service.cloturer(annonceId, Courant.id(user));
    }
}
