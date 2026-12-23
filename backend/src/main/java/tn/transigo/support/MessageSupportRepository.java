package tn.transigo.support;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;

public interface MessageSupportRepository extends JpaRepository<MessageSupport, Long> {

    Page<MessageSupport> findByStatutOrderByCreeLeDesc(MessageSupport.Statut statut, Pageable pageable);

    /** Anti-abus : nombre de messages récents envoyés avec le même contact. */
    long countByContactAndCreeLeAfter(String contact, Instant depuis);
}
