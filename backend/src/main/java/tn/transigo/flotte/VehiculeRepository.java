package tn.transigo.flotte;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface VehiculeRepository extends JpaRepository<Vehicule, Long> {

    /** Charge le type et les documents en une seule requête (évite le problème N+1). */
    @EntityGraph(attributePaths = {"type", "documents"})
    List<Vehicule> findByTransporteurIdOrderByCreeLeDesc(Long transporteurId);

    @EntityGraph(attributePaths = {"type", "documents", "transporteur"})
    Optional<Vehicule> findWithDetailsById(Long id);

    boolean existsByImmatriculation(String immatriculation);

    boolean existsByImmatriculationAndIdNot(String immatriculation, Long id);
}
