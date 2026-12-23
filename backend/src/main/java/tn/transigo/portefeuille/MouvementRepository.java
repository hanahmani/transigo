package tn.transigo.portefeuille;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MouvementRepository extends JpaRepository<MouvementPortefeuille, Long> {

    Page<MouvementPortefeuille> findByPortefeuilleTransporteurIdOrderByCreeLeDesc(Long transporteurId, Pageable pageable);
}
