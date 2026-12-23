package tn.transigo.portefeuille;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface PortefeuilleRepository extends JpaRepository<Portefeuille, Long> {

    List<Portefeuille> findByTransporteurIdOrderByDevise(Long transporteurId);

    Optional<Portefeuille> findByTransporteurIdAndDevise(Long transporteurId, String devise);

    boolean existsByTransporteurIdAndDevise(Long transporteurId, String devise);

    /** Crée le portefeuille s'il n'existe pas ; sans effet si un autre mouvement vient de le créer. */
    @Modifying
    @Query(value = "insert into portefeuille (transporteur_id, devise, solde) values (:transporteurId, :devise, 0) "
            + "on duplicate key update solde = solde", nativeQuery = true)
    void creerSiAbsent(Long transporteurId, String devise);

    /** Verrou en écriture : deux débits simultanés ne peuvent pas lire le même solde. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Portefeuille p where p.transporteurId = :transporteurId and p.devise = :devise")
    Optional<Portefeuille> verrouiller(Long transporteurId, String devise);

    Page<Portefeuille> findAllByOrderBySoldeAsc(Pageable pageable);
}
