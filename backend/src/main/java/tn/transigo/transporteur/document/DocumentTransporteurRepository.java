package tn.transigo.transporteur.document;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DocumentTransporteurRepository extends JpaRepository<DocumentTransporteur, Long> {

    List<DocumentTransporteur> findByUtilisateurIdOrderByTypeAsc(Long utilisateurId);

    Optional<DocumentTransporteur> findByUtilisateurIdAndType(Long utilisateurId, TypeDocumentTransporteur type);

    Optional<DocumentTransporteur> findByIdAndUtilisateurId(Long id, Long utilisateurId);
}
