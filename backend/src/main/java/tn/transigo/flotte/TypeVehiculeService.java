package tn.transigo.flotte;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.flotte.dto.FlotteDtos.TypeVehiculeDto;
import tn.transigo.flotte.dto.FlotteDtos.TypeVehiculeRequest;

import java.util.List;

@Service
@Transactional
public class TypeVehiculeService {

    private final TypeVehiculeRepository repository;

    public TypeVehiculeService(TypeVehiculeRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<TypeVehiculeDto> listerActifs() {
        return repository.findByActifTrueOrderByLibelleAsc().stream().map(TypeVehiculeDto::from).toList();
    }

    @Transactional(readOnly = true)
    public List<TypeVehiculeDto> listerTous() {
        return repository.findAllByOrderByLibelleAsc().stream().map(TypeVehiculeDto::from).toList();
    }

    public TypeVehiculeDto creer(TypeVehiculeRequest req) {
        String libelle = req.libelle().trim();
        if (repository.existsByLibelleIgnoreCase(libelle)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ce type de véhicule existe déjà");
        }
        TypeVehicule t = new TypeVehicule();
        t.setLibelle(libelle);
        t.setDescription(vide(req.description()));
        t.setActif(req.actif() == null || req.actif());
        return TypeVehiculeDto.from(repository.save(t));
    }

    public TypeVehiculeDto modifier(Long id, TypeVehiculeRequest req) {
        TypeVehicule t = repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Type de véhicule introuvable"));
        String libelle = req.libelle().trim();
        if (repository.existsByLibelleIgnoreCaseAndIdNot(libelle, id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ce type de véhicule existe déjà");
        }
        t.setLibelle(libelle);
        t.setDescription(vide(req.description()));
        if (req.actif() != null) {
            t.setActif(req.actif());   // un type désactivé n'est plus proposé, mais les véhicules existants le gardent
        }
        return TypeVehiculeDto.from(t);
    }

    /** Utilisé à la création / modification d'un véhicule. */
    public TypeVehicule typeActif(Long id) {
        return repository.findById(id)
                .filter(TypeVehicule::isActif)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Type de véhicule invalide"));
    }

    private static String vide(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
