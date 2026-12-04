package tn.transigo.transporteur;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ProfilTransporteurRepository extends JpaRepository<ProfilTransporteur, Long> {

    /** Charge le profil avec son compte, ses activités, zones et véhicules en une requête. */
    @EntityGraph(attributePaths = {"utilisateur", "activites", "paysDesservis", "regions", "categories"})
    Optional<ProfilTransporteur> findWithDetailsByUtilisateurId(Long utilisateurId);
}
