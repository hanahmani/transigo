package tn.transigo.referentiel;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CategorieVehiculeRepository extends JpaRepository<CategorieVehicule, Long> {
    List<CategorieVehicule> findByActifTrueOrderByActiviteAscOrdreAsc();
}
