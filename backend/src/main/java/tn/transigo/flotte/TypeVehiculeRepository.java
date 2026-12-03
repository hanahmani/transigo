package tn.transigo.flotte;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TypeVehiculeRepository extends JpaRepository<TypeVehicule, Long> {

    List<TypeVehicule> findByActifTrueOrderByLibelleAsc();

    List<TypeVehicule> findAllByOrderByLibelleAsc();

    boolean existsByLibelleIgnoreCase(String libelle);

    boolean existsByLibelleIgnoreCaseAndIdNot(String libelle, Long id);
}
