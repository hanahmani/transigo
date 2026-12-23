package tn.transigo.annonce;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.transigo.referentiel.Activite;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AnnonceRepository extends JpaRepository<Annonce, Long> {

    @EntityGraph(attributePaths = {"categories"})
    Page<Annonce> findByClientIdAndStatutIn(Long clientId, Collection<StatutAnnonce> statuts, Pageable pageable);

    @EntityGraph(attributePaths = {"categories", "client"})
    Optional<Annonce> findWithDetailsById(Long id);

    /**
     * Verrou en écriture, à prendre avant de changer le statut d'une annonce ou de ses offres : deux actions
     * simultanées (deux acceptations, annulation et démarrage…) passent l'une après l'autre.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Annonce a where a.id = :id")
    Optional<Annonce> verrouiller(@Param("id") Long id);

    long countByClientIdAndStatutIn(Long clientId, Collection<StatutAnnonce> statuts);

    /**
     * Fil d'un transporteur : annonces ouvertes et à venir, dans ses activités et ses pays,
     * compatibles avec la capacité de ses véhicules. Filtres facultatifs : activité, dates, distance.
     */
    @EntityGraph(attributePaths = {"categories", "client"})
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
              and (a.categories is empty or exists (
                    select c.id from CategorieVehicule c where c member of a.categories and c.id in :categories))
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
                      @Param("categories") Collection<Long> categories,
                      Pageable pageable);

    /** Annonces ouvertes dont la date est passée : elles vont expirer. */
    @EntityGraph(attributePaths = {"client"})
    List<Annonce> findByStatutInAndDateTransportBefore(Collection<StatutAnnonce> statuts, LocalDate date);

    /** Administration : toutes les annonces, filtrables par statut et service. */
    @EntityGraph(attributePaths = {"categories", "client"})
    @Query("""
            select a from Annonce a
            where (:statut is null or a.statut = :statut)
              and (:activite is null or a.activite = :activite)
            """)
    Page<Annonce> rechercher(@Param("statut") StatutAnnonce statut, @Param("activite") Activite activite, Pageable pageable);

    /** Courses confirmées ou en cours d'un client (bloque la suppression du compte). */
    @Query("select count(a) from Annonce a where a.client.id = :client and a.statut in "
            + "(tn.transigo.annonce.StatutAnnonce.CONFIRMEE, tn.transigo.annonce.StatutAnnonce.EN_COURS)")
    long coursesActives(@Param("client") Long clientId);

    List<Annonce> findByClientIdAndStatutIn(Long clientId, Collection<StatutAnnonce> statuts);
}
