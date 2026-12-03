package tn.transigo.flotte.document;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DocumentVehiculeRepository extends JpaRepository<DocumentVehicule, Long> {

    @EntityGraph(attributePaths = {"vehicule", "vehicule.transporteur"})
    List<DocumentVehicule> findByStatutOrderByCreeLeAsc(StatutDocument statut);

    @EntityGraph(attributePaths = {"vehicule", "vehicule.transporteur"})
    Optional<DocumentVehicule> findWithVehiculeById(Long id);
}
