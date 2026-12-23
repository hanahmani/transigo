package tn.transigo.annonce;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import tn.transigo.referentiel.Activite;
import tn.transigo.referentiel.CategorieVehicule;
import tn.transigo.utilisateur.Utilisateur;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.Set;

/** Demande de transport publiée par un client. */
@Entity
@Table(name = "annonce")
public class Annonce {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "client_id", nullable = false)
    private Utilisateur client;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Activite activite;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatutAnnonce statut = StatutAnnonce.PUBLIEE;

    @Column(name = "date_transport", nullable = false)
    private LocalDate dateTransport;

    private LocalTime heure;

    @Column(name = "date_retour")
    private LocalDate dateRetour;

    @Column(name = "heure_retour")
    private LocalTime heureRetour;

    @Embedded
    @AttributeOverrides({
            @AttributeOverride(name = "adresse", column = @Column(name = "depart_adresse", nullable = false)),
            @AttributeOverride(name = "pays", column = @Column(name = "depart_pays", nullable = false, length = 2)),
            @AttributeOverride(name = "lat", column = @Column(name = "depart_lat", nullable = false)),
            @AttributeOverride(name = "lng", column = @Column(name = "depart_lng", nullable = false)),
    })
    private Lieu depart;

    @Embedded
    @AttributeOverrides({
            @AttributeOverride(name = "adresse", column = @Column(name = "arrivee_adresse", nullable = false)),
            @AttributeOverride(name = "pays", column = @Column(name = "arrivee_pays", nullable = false, length = 2)),
            @AttributeOverride(name = "lat", column = @Column(name = "arrivee_lat", nullable = false)),
            @AttributeOverride(name = "lng", column = @Column(name = "arrivee_lng", nullable = false)),
    })
    private Lieu arrivee;

    @Column(name = "distance_km", nullable = false, precision = 7, scale = 1)
    private BigDecimal distanceKm;

    @Column(name = "duree_min")
    private Integer dureeMin;

    /** Vrai quand l'itinéraire n'a pas pu être calculé : distance à vol d'oiseau majorée. */
    @Column(name = "distance_estimee", nullable = false)
    private boolean distanceEstimee;

    /** Types de véhicule souhaités : seuls les transporteurs qui en ont un voient l'annonce (vide = tous). */
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "annonce_categorie",
            joinColumns = @JoinColumn(name = "annonce_id"),
            inverseJoinColumns = @JoinColumn(name = "categorie_id"))
    private Set<CategorieVehicule> categories = new HashSet<>();

    /** Copie du poids (fret) pour filtrer le fil des transporteurs selon la capacité de leurs véhicules. */
    @Column(name = "poids_kg")
    private Integer poidsKg;

    /** Copie du nombre de places (bus), pour le même usage. */
    @Column(name = "nb_places")
    private Integer nbPlaces;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "json")
    private DetailsAnnonce details;

    @Column(length = 1000)
    private String commentaire;

    @Column(name = "cree_le", nullable = false)
    private Instant creeLe = Instant.now();

    @Column(name = "publiee_le")
    private Instant publieeLe;

    @Column(name = "annulee_le")
    private Instant annuleeLe;

    /** Début réel de la course, signalé par le transporteur. */
    @Column(name = "demarree_le")
    private Instant demarreeLe;

    /** Livraison réelle (ou fin du trajet), signalée par le transporteur. */
    @Column(name = "livree_le")
    private Instant livreeLe;

    /** Motif du retrait par l'administrateur (modération). */
    @Column(name = "motif_moderation", length = 500)
    private String motifModeration;

    public Long getId() { return id; }
    public Utilisateur getClient() { return client; }
    public void setClient(Utilisateur client) { this.client = client; }
    public Activite getActivite() { return activite; }
    public void setActivite(Activite activite) { this.activite = activite; }
    public StatutAnnonce getStatut() { return statut; }
    public void setStatut(StatutAnnonce statut) { this.statut = statut; }
    public LocalDate getDateTransport() { return dateTransport; }
    public void setDateTransport(LocalDate dateTransport) { this.dateTransport = dateTransport; }
    public LocalTime getHeure() { return heure; }
    public void setHeure(LocalTime heure) { this.heure = heure; }
    public LocalDate getDateRetour() { return dateRetour; }
    public void setDateRetour(LocalDate dateRetour) { this.dateRetour = dateRetour; }
    public LocalTime getHeureRetour() { return heureRetour; }
    public void setHeureRetour(LocalTime heureRetour) { this.heureRetour = heureRetour; }
    public Lieu getDepart() { return depart; }
    public void setDepart(Lieu depart) { this.depart = depart; }
    public Lieu getArrivee() { return arrivee; }
    public void setArrivee(Lieu arrivee) { this.arrivee = arrivee; }
    public BigDecimal getDistanceKm() { return distanceKm; }
    public void setDistanceKm(BigDecimal distanceKm) { this.distanceKm = distanceKm; }
    public Integer getDureeMin() { return dureeMin; }
    public void setDureeMin(Integer dureeMin) { this.dureeMin = dureeMin; }
    public boolean isDistanceEstimee() { return distanceEstimee; }
    public void setDistanceEstimee(boolean distanceEstimee) { this.distanceEstimee = distanceEstimee; }
    public Set<CategorieVehicule> getCategories() { return categories; }
    public Integer getPoidsKg() { return poidsKg; }
    public void setPoidsKg(Integer poidsKg) { this.poidsKg = poidsKg; }
    public Integer getNbPlaces() { return nbPlaces; }
    public void setNbPlaces(Integer nbPlaces) { this.nbPlaces = nbPlaces; }
    public DetailsAnnonce getDetails() { return details; }
    public void setDetails(DetailsAnnonce details) { this.details = details; }
    public String getCommentaire() { return commentaire; }
    public void setCommentaire(String commentaire) { this.commentaire = commentaire; }
    public Instant getCreeLe() { return creeLe; }
    public Instant getPublieeLe() { return publieeLe; }
    public void setPublieeLe(Instant publieeLe) { this.publieeLe = publieeLe; }
    public Instant getAnnuleeLe() { return annuleeLe; }
    public void setAnnuleeLe(Instant annuleeLe) { this.annuleeLe = annuleeLe; }
    public Instant getDemarreeLe() { return demarreeLe; }
    public void setDemarreeLe(Instant demarreeLe) { this.demarreeLe = demarreeLe; }
    public Instant getLivreeLe() { return livreeLe; }
    public void setLivreeLe(Instant livreeLe) { this.livreeLe = livreeLe; }
    public String getMotifModeration() { return motifModeration; }
    public void setMotifModeration(String motifModeration) { this.motifModeration = motifModeration; }
}
