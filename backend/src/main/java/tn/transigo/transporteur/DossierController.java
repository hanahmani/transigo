package tn.transigo.transporteur;

import org.springframework.core.io.Resource;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.transigo.commun.web.Courant;
import tn.transigo.transporteur.DossierDtos.DocumentDto;
import tn.transigo.transporteur.DossierDtos.DossierDto;
import tn.transigo.transporteur.document.TypeDocumentTransporteur;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

@RestController
@RequestMapping("/api")
public class DossierController {

    private final DossierService service;

    public DossierController(DossierService service) {
        this.service = service;
    }

    /** Accessible même avant la validation du compte : c'est là que le transporteur complète son dossier. */
    @GetMapping("/transporteur/dossier")
    @PreAuthorize("hasRole('TRANSPORTEUR')")
    public DossierDto dossier(@AuthenticationPrincipal UserDetails user) {
        return service.dossier(Courant.id(user));
    }

    @PostMapping(value = "/transporteur/dossier/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('TRANSPORTEUR')")
    @ResponseStatus(HttpStatus.CREATED)
    public DocumentDto ajouterDocument(@RequestParam TypeDocumentTransporteur type,
                                       @RequestParam(required = false)
                                       @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateExpiration,
                                       @RequestParam MultipartFile fichier,
                                       @AuthenticationPrincipal UserDetails user) {
        return service.ajouterDocument(Courant.id(user), type, dateExpiration, fichier);
    }

    @DeleteMapping("/transporteur/dossier/documents/{id}")
    @PreAuthorize("hasRole('TRANSPORTEUR')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimerDocument(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        service.supprimerDocument(Courant.id(user), id);
    }

    /** Affiche le fichier dans le navigateur (propriétaire ou administrateur). */
    @GetMapping("/documents-transporteur/{id}/fichier")
    public ResponseEntity<Resource> fichier(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        DossierService.Fichier f = service.fichier(id, Courant.id(user), Courant.estAdmin(user));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(f.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(f.nom(), StandardCharsets.UTF_8).build().toString())
                .body(f.ressource());
    }
}
