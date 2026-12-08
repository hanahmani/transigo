package tn.transigo.flotte;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface VehiculeRepository extends JpaRepository<Vehicule, Long> {

    /** Véhicules non supprimés, avec catégorie, documents et équipements en une requête. */
    @EntityGraph(attributePaths = {"categorie", "documents", "equipements"})
    List<Vehicule> findByTransporteurIdAndSupprimeLeIsNullOrderByCreeLeDesc(Long transporteurId);

    @EntityGraph(attributePaths = {"categorie", "documents", "equipements", "transporteur"})
    Optional<Vehicule> findWithDetailsByIdAndSupprimeLeIsNull(Long id);

    boolean existsByPaysCodeAndImmatriculationAndSupprimeLeIsNull(String paysCode, String immatriculation);

    boolean existsByPaysCodeAndImmatriculationAndSupprimeLeIsNullAndIdNot(String paysCode, String immatriculation, Long id);
}
