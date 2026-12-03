package tn.transigo.flotte.document;

import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import tn.transigo.flotte.dto.FlotteDtos.DocumentDto;
import tn.transigo.flotte.dto.FlotteDtos.DocumentEnAttenteDto;
import tn.transigo.flotte.dto.FlotteDtos.RefusRequest;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api")
public class DocumentController {

    private final DocumentService service;

    public DocumentController(DocumentService service) {
        this.service = service;
    }

    /** Affiche le fichier dans le navigateur (propriétaire du véhicule ou administrateur). */
    @GetMapping("/documents/{id}/fichier")
    public ResponseEntity<Resource> fichier(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        boolean admin = user.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        DocumentService.Fichier f = service.fichier(id, user.getUsername(), admin);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(f.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(f.nom(), StandardCharsets.UTF_8).build().toString())
                .body(f.ressource());
    }

    @GetMapping("/admin/documents/en-attente")
    @PreAuthorize("hasRole('ADMIN')")
    public List<DocumentEnAttenteDto> enAttente() {
        return service.enAttente();
    }

    @PutMapping("/admin/documents/{id}/valider")
    @PreAuthorize("hasRole('ADMIN')")
    public DocumentDto valider(@PathVariable Long id) {
        return service.valider(id);
    }

    @PutMapping("/admin/documents/{id}/refuser")
    @PreAuthorize("hasRole('ADMIN')")
    public DocumentDto refuser(@PathVariable Long id, @Valid @RequestBody RefusRequest req) {
        return service.refuser(id, req.motif());
    }
}
