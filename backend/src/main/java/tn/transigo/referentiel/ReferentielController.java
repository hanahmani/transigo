package tn.transigo.referentiel;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.transigo.referentiel.ReferentielDtos.CategorieVehiculeDto;
import tn.transigo.referentiel.ReferentielDtos.PaysDto;
import tn.transigo.referentiel.ReferentielDtos.RegionDto;

import java.util.List;

/** Listes publiques utilisées par les formulaires d'inscription (sans connexion). */
@RestController
@RequestMapping("/api/referentiel")
public class ReferentielController {

    private final PaysRepository pays;
    private final RegionRepository regions;
    private final CategorieVehiculeRepository categories;

    public ReferentielController(PaysRepository pays, RegionRepository regions, CategorieVehiculeRepository categories) {
        this.pays = pays;
        this.regions = regions;
        this.categories = categories;
    }

    @GetMapping("/pays")
    public List<PaysDto> pays() {
        return pays.findByActifTrueOrderByOrdreAsc().stream().map(PaysDto::from).toList();
    }

    @GetMapping("/regions")
    public List<RegionDto> regions() {
        return regions.findAllByOrderByPaysCodeAscOrdreAsc().stream().map(RegionDto::from).toList();
    }

    @GetMapping("/categories-vehicule")
    public List<CategorieVehiculeDto> categoriesVehicule() {
        return categories.findByActifTrueOrderByActiviteAscOrdreAsc().stream().map(CategorieVehiculeDto::from).toList();
    }
}
