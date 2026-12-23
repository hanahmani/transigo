package tn.transigo.offre;

import jakarta.persistence.*;
import tn.transigo.annonce.Annonce;
import tn.transigo.flotte.Vehicule;
import tn.transigo.utilisateur.Utilisateur;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

/** Proposition d'un transporteur sur une annonce : prix, date, véhicule et message. Une seule par annonce et transporteur. */
@Entity
@Table(name = "offre")
public class Offre {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "annonce_id", nullable = false)
    private Annonce annonce;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "transporteur_id", nullable = false)
    private Utilisateur transporteur;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vehicule_id", nullable = false)
    private Vehicule vehicule;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal prix;

    @Column(nullable = false, length = 3)
    private String devise;

    @Column(name = "date_proposee", nullable = false)
    private LocalDate dateProposee;

    @Column(name = "heure_proposee")
    private LocalTime heureProposee;

    @Column(length = 500)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatutOffre statut = StatutOffre.ENVOYEE;

    /** Commission débitée du portefeuille à l'acceptation (remboursée si la course est annulée). */
    @Column(precision = 10, scale = 2)
    private BigDecimal commission;

    @Column(name = "cree_le", nullable = false)
    private Instant creeLe = Instant.now();

    @Column(name = "modifiee_le", nullable = false)
    private Instant modifieeLe = Instant.now();

    @Column(name = "repondue_le")
    private Instant reponduLe;

    public Long getId() { return id; }
    public Annonce getAnnonce() { return annonce; }
    public void setAnnonce(Annonce annonce) { this.annonce = annonce; }
    public Utilisateur getTransporteur() { return transporteur; }
    public void setTransporteur(Utilisateur transporteur) { this.transporteur = transporteur; }
    public Vehicule getVehicule() { return vehicule; }
    public void setVehicule(Vehicule vehicule) { this.vehicule = vehicule; }
    public BigDecimal getPrix() { return prix; }
    public void setPrix(BigDecimal prix) { this.prix = prix; }
    public String getDevise() { return devise; }
    public void setDevise(String devise) { this.devise = devise; }
    public LocalDate getDateProposee() { return dateProposee; }
    public void setDateProposee(LocalDate dateProposee) { this.dateProposee = dateProposee; }
    public LocalTime getHeureProposee() { return heureProposee; }
    public void setHeureProposee(LocalTime heureProposee) { this.heureProposee = heureProposee; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public StatutOffre getStatut() { return statut; }
    public void setStatut(StatutOffre statut) { this.statut = statut; }
    public BigDecimal getCommission() { return commission; }
    public void setCommission(BigDecimal commission) { this.commission = commission; }
    public Instant getCreeLe() { return creeLe; }
    public Instant getModifieeLe() { return modifieeLe; }
    public void setModifieeLe(Instant modifieeLe) { this.modifieeLe = modifieeLe; }
    public Instant getReponduLe() { return reponduLe; }
    public void setReponduLe(Instant reponduLe) { this.reponduLe = reponduLe; }
}
