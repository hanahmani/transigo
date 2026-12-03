package tn.transigo.flotte;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.transigo.flotte.dto.FlotteDtos.TypeVehiculeDto;
import tn.transigo.flotte.dto.FlotteDtos.TypeVehiculeRequest;

import java.util.List;

@RestController
@RequestMapping("/api")
public class TypeVehiculeController {

    private final TypeVehiculeService service;

    public TypeVehiculeController(TypeVehiculeService service) {
        this.service = service;
    }

    /** Types proposés dans les formulaires (tout utilisateur connecté). */
    @GetMapping("/types-vehicule")
    public List<TypeVehiculeDto> actifs() {
        return service.listerActifs();
    }

    @GetMapping("/admin/types-vehicule")
    @PreAuthorize("hasRole('ADMIN')")
    public List<TypeVehiculeDto> tous() {
        return service.listerTous();
    }

    @PostMapping("/admin/types-vehicule")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public TypeVehiculeDto creer(@Valid @RequestBody TypeVehiculeRequest req) {
        return service.creer(req);
    }

    @PutMapping("/admin/types-vehicule/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public TypeVehiculeDto modifier(@PathVariable Long id, @Valid @RequestBody TypeVehiculeRequest req) {
        return service.modifier(id, req);
    }
}
