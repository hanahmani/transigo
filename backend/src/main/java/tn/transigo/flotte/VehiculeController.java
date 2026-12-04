package tn.transigo.flotte;

import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.transigo.commun.web.Courant;
import tn.transigo.flotte.document.TypeDocument;
import tn.transigo.flotte.dto.FlotteDtos.DisponibiliteRequest;
import tn.transigo.flotte.dto.FlotteDtos.DocumentDto;
import tn.transigo.flotte.dto.FlotteDtos.VehiculeDto;
import tn.transigo.flotte.dto.FlotteDtos.VehiculeRequest;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/transporteur/vehicules")
@PreAuthorize("hasRole('TRANSPORTEUR')")
public class VehiculeController {

    private final VehiculeService service;

    public VehiculeController(VehiculeService service) {
        this.service = service;
    }

    @GetMapping
    public List<VehiculeDto> lister(@AuthenticationPrincipal UserDetails user) {
        return service.lister(Courant.id(user));
    }

    @GetMapping("/{id}")
    public VehiculeDto detail(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        return service.detail(id, Courant.id(user));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public VehiculeDto creer(@Valid @RequestBody VehiculeRequest req, @AuthenticationPrincipal UserDetails user) {
        return service.creer(req, Courant.id(user));
    }

    @PutMapping("/{id}")
    public VehiculeDto modifier(@PathVariable Long id, @Valid @RequestBody VehiculeRequest req,
                                @AuthenticationPrincipal UserDetails user) {
        return service.modifier(id, req, Courant.id(user));
    }

    @PatchMapping("/{id}/disponibilite")
    public VehiculeDto disponibilite(@PathVariable Long id, @Valid @RequestBody DisponibiliteRequest req,
                                     @AuthenticationPrincipal UserDetails user) {
        return service.changerDisponibilite(id, req.disponible(), Courant.id(user));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        service.supprimer(id, Courant.id(user));
    }

    @PostMapping(value = "/{id}/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public DocumentDto ajouterDocument(@PathVariable Long id,
                                       @RequestParam TypeDocument type,
                                       @RequestParam(required = false)
                                       @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateExpiration,
                                       @RequestParam MultipartFile fichier,
                                       @AuthenticationPrincipal UserDetails user) {
        return service.ajouterDocument(id, type, dateExpiration, fichier, Courant.id(user));
    }

    @DeleteMapping("/{id}/documents/{documentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimerDocument(@PathVariable Long id, @PathVariable Long documentId,
                                  @AuthenticationPrincipal UserDetails user) {
        service.supprimerDocument(id, documentId, Courant.id(user));
    }
}
