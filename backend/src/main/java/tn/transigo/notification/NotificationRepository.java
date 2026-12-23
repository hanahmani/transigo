package tn.transigo.notification;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    Page<Notification> findByUtilisateurIdOrderByCreeLeDesc(Long utilisateurId, Pageable pageable);

    long countByUtilisateurIdAndLueFalse(Long utilisateurId);

    Optional<Notification> findByIdAndUtilisateurId(Long id, Long utilisateurId);

    @Modifying
    @Query("update Notification n set n.lue = true where n.utilisateurId = :id and n.lue = false")
    int toutMarquerLu(@Param("id") Long utilisateurId);

    @Modifying
    @Query("delete from Notification n where n.utilisateurId = :id")
    void supprimerTout(@Param("id") Long utilisateurId);
}
