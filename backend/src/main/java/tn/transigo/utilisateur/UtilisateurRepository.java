package tn.transigo.utilisateur;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface UtilisateurRepository extends JpaRepository<Utilisateur, Long> {

    Optional<Utilisateur> findByEmail(String email);

    Optional<Utilisateur> findByTelephone(String telephone);

    boolean existsByRole(Role role);

    List<Utilisateur> findByStatutAndCreeLeBefore(StatutCompte statut, Instant limite);

    Page<Utilisateur> findByRoleAndStatutAndSupprimeLeIsNull(Role role, StatutCompte statut, Pageable pageable);
}
