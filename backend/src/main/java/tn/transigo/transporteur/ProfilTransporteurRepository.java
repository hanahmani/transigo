package tn.transigo.transporteur;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ProfilTransporteurRepository extends JpaRepository<ProfilTransporteur, Long> {

    /** Charge le profil avec son compte, ses activités, zones et véhicules en une requête. */
    @EntityGraph(attributePaths = {"utilisateur", "activites", "paysDesservis", "regions", "categories"})
    Optional<ProfilTransporteur> findWithDetailsByUtilisateurId(Long utilisateurId);

    /** Transporteurs validés qui couvrent cette activité dans l'un de ces pays (filtrés ensuite selon leur flotte). */
    @org.springframework.data.jpa.repository.Query("""
            select distinct p.utilisateur.id from ProfilTransporteur p
              join p.activites act join p.paysDesservis pd
            where p.utilisateur.statut = tn.transigo.utilisateur.StatutCompte.ACTIF
              and act = :activite and pd.code in :pays""")
    java.util.List<Long> candidats(@org.springframework.data.repository.query.Param("activite") tn.transigo.referentiel.Activite activite,
                                   @org.springframework.data.repository.query.Param("pays") java.util.Collection<String> pays);
}
