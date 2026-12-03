package tn.transigo.referentiel;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.transigo.referentiel.ReferentielDtos.CategorieVehiculeDto;
import tn.transigo.referentiel.ReferentielDtos.GouvernoratDto;

import java.util.List;

/** Listes publiques utilisées par les formulaires d'inscription (sans connexion). */
@RestController
@RequestMapping("/api/referentiel")
public class ReferentielController {

    private final GouvernoratRepository gouvernorats;
    private final CategorieVehiculeRepository categories;

    public ReferentielController(GouvernoratRepository gouvernorats, CategorieVehiculeRepository categories) {
        this.gouvernorats = gouvernorats;
        this.categories = categories;
    }

    @GetMapping("/gouvernorats")
    public List<GouvernoratDto> gouvernorats() {
        return gouvernorats.findAllByOrderByOrdreAsc().stream().map(GouvernoratDto::from).toList();
    }

    @GetMapping("/categories-vehicule")
    public List<CategorieVehiculeDto> categoriesVehicule() {
        return categories.findByActifTrueOrderByActiviteAscOrdreAsc().stream().map(CategorieVehiculeDto::from).toList();
    }
}
