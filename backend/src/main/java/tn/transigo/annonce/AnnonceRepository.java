package tn.transigo.annonce;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.transigo.referentiel.Activite;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.Optional;

public interface AnnonceRepository extends JpaRepository<Annonce, Long> {

    @EntityGraph(attributePaths = {"categorie"})
    Page<Annonce> findByClientIdAndStatutIn(Long clientId, Collection<StatutAnnonce> statuts, Pageable pageable);

    @EntityGraph(attributePaths = {"categorie", "client"})
    Optional<Annonce> findWithDetailsById(Long id);

    long countByClientIdAndStatutIn(Long clientId, Collection<StatutAnnonce> statuts);

    /**
     * Fil d'un transporteur : annonces ouvertes et à venir, dans ses activités et ses pays,
     * compatibles avec la capacité de ses véhicules. Filtres facultatifs : activité, dates, distance.
     */
    @EntityGraph(attributePaths = {"categorie", "client"})
    @Query("""
            select a from Annonce a
            where a.statut in :statuts
              and a.dateTransport >= :depuis
              and a.activite in :activites
              and (a.depart.pays in :pays or a.arrivee.pays in :pays)
              and (a.poidsKg is null or a.poidsKg <= :poidsMaxKg)
              and (a.nbPlaces is null or a.nbPlaces <= :placesMax)
              and (:activite is null or a.activite = :activite)
              and (:dateMax is null or a.dateTransport <= :dateMax)
              and (:distanceMax is null or a.distanceKm <= :distanceMax)
            """)
    Page<Annonce> fil(@Param("statuts") Collection<StatutAnnonce> statuts,
                      @Param("depuis") LocalDate depuis,
                      @Param("activites") Collection<Activite> activites,
                      @Param("pays") Collection<String> pays,
                      @Param("poidsMaxKg") int poidsMaxKg,
                      @Param("placesMax") int placesMax,
                      @Param("activite") Activite activite,
                      @Param("dateMax") LocalDate dateMax,
                      @Param("distanceMax") BigDecimal distanceMax,
                      Pageable pageable);

    /** Les annonces dont la date est passée sans confirmation deviennent « expirées ». */
    @Modifying
    @Query("update Annonce a set a.statut = tn.transigo.annonce.StatutAnnonce.EXPIREE "
            + "where a.statut in :statuts and a.dateTransport < :aujourdhui")
    int expirer(@Param("statuts") Collection<StatutAnnonce> statuts, @Param("aujourdhui") LocalDate aujourdhui);
}
