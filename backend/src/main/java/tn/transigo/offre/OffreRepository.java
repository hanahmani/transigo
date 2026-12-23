package tn.transigo.offre;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.transigo.annonce.StatutAnnonce;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OffreRepository extends JpaRepository<Offre, Long> {

    @EntityGraph(attributePaths = {"transporteur", "vehicule", "vehicule.categorie", "vehicule.equipements"})
    List<Offre> findByAnnonceIdAndStatutInOrderByPrixAsc(Long annonceId, Collection<StatutOffre> statuts);

    @EntityGraph(attributePaths = {"vehicule", "vehicule.categorie"})
    Optional<Offre> findByAnnonceIdAndTransporteurId(Long annonceId, Long transporteurId);

    /** Annonce d'une offre, pour la verrouiller avant de lire l'offre. */
    @Query("select o.annonce.id from Offre o where o.id = :id")
    Optional<Long> annonceDe(@Param("id") Long offreId);

    @EntityGraph(attributePaths = {"annonce", "annonce.client", "annonce.categories", "transporteur", "vehicule", "vehicule.categorie"})
    Optional<Offre> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"annonce", "annonce.client", "annonce.categories", "vehicule", "vehicule.categorie"})
    Page<Offre> findByTransporteurIdAndStatutIn(Long transporteurId, Collection<StatutOffre> statuts, Pageable pageable);

    /** « Acceptées » : courses confirmées, en cours ou livrées, tant que le client ne les a pas clôturées. */
    @EntityGraph(attributePaths = {"annonce", "annonce.client", "annonce.categories", "vehicule", "vehicule.categorie"})
    @Query("select o from Offre o where o.transporteur.id = :t and o.statut = tn.transigo.offre.StatutOffre.ACCEPTEE "
            + "and o.annonce.statut <> tn.transigo.annonce.StatutAnnonce.CLOTUREE")
    Page<Offre> coursesNonCloturees(@Param("t") Long transporteurId, Pageable pageable);

    /** « Terminées » : courses clôturées, et offres dans un des statuts donnés (annulées, non retenues…). */
    @EntityGraph(attributePaths = {"annonce", "annonce.client", "annonce.categories", "vehicule", "vehicule.categorie"})
    @Query("select o from Offre o where o.transporteur.id = :t and (o.statut in :statuts "
            + "or (o.statut = tn.transigo.offre.StatutOffre.ACCEPTEE and o.annonce.statut = tn.transigo.annonce.StatutAnnonce.CLOTUREE))")
    Page<Offre> terminees(@Param("t") Long transporteurId, @Param("statuts") Collection<StatutOffre> statuts, Pageable pageable);

    /** Annonce, devise et prix des offres en attente d'un transporteur : leur commission est réservée sur son solde. */
    @Query("select o.annonce.id, o.devise, o.prix from Offre o where o.transporteur.id = :t "
            + "and o.statut = tn.transigo.offre.StatutOffre.ENVOYEE")
    List<Object[]> enAttente(@Param("t") Long transporteurId);

    /** Véhicule, date et annonce des courses confirmées ou en cours d'un transporteur. */
    @Query("select o.vehicule.id, o.dateProposee, o.annonce.id from Offre o where o.transporteur.id = :t "
            + "and o.statut = tn.transigo.offre.StatutOffre.ACCEPTEE and o.annonce.statut in "
            + "(tn.transigo.annonce.StatutAnnonce.CONFIRMEE, tn.transigo.annonce.StatutAnnonce.EN_COURS)")
    List<Object[]> occupations(@Param("t") Long transporteurId);

    List<Offre> findByAnnonceIdAndStatut(Long annonceId, StatutOffre statut);

    long countByAnnonceIdAndStatut(Long annonceId, StatutOffre statut);

    /** Statut de l'offre du transporteur sur chaque annonce de son fil. */
    @Query("select o.annonce.id, o.statut from Offre o where o.transporteur.id = :t and o.annonce.id in :annonces")
    List<Object[]> statutsPour(@Param("t") Long transporteurId, @Param("annonces") Collection<Long> annonces);

    /** Nombre d'offres en attente par annonce (liste « Mes annonces » du client). */
    @Query("select o.annonce.id, count(o) from Offre o where o.statut = tn.transigo.offre.StatutOffre.ENVOYEE "
            + "and o.annonce.id in :annonces group by o.annonce.id")
    List<Object[]> nombresEnAttente(@Param("annonces") Collection<Long> annonces);

    /** Courses menées à bien par un transporteur (affiché au client avec ses offres). */
    @Query("select count(o) from Offre o where o.transporteur.id = :t and o.statut = tn.transigo.offre.StatutOffre.ACCEPTEE "
            + "and o.annonce.statut in :statuts")
    long coursesRealisees(@Param("t") Long transporteurId, @Param("statuts") Collection<StatutAnnonce> statuts);

    @EntityGraph(attributePaths = {"annonce", "transporteur", "vehicule", "vehicule.categorie"})
    Optional<Offre> findFirstByAnnonceIdAndStatutIn(Long annonceId, Collection<StatutOffre> statuts);

    /** Offres d'un transporteur sur des courses confirmées ou en cours (bloque la suppression du compte). */
    @Query("select count(o) from Offre o where o.transporteur.id = :t and o.statut = tn.transigo.offre.StatutOffre.ACCEPTEE "
            + "and o.annonce.statut in (tn.transigo.annonce.StatutAnnonce.CONFIRMEE, tn.transigo.annonce.StatutAnnonce.EN_COURS)")
    long coursesActives(@Param("t") Long transporteurId);

    List<Offre> findByTransporteurIdAndStatut(Long transporteurId, StatutOffre statut);
}
