package tn.transigo.flotte;

import jakarta.persistence.*;
import tn.transigo.flotte.document.DocumentVehicule;
import tn.transigo.referentiel.Activite;
import tn.transigo.referentiel.CategorieVehicule;
import tn.transigo.utilisateur.Utilisateur;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@Entity
@Table(name = "vehicule")
public class Vehicule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "transporteur_id", nullable = false)
    private Utilisateur transporteur;

    /** Catégorie (camion moyen, dépanneuse plateau, minibus...) : elle détermine l'activité du véhicule. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categorie_id", nullable = false)
    private CategorieVehicule categorie;

    /** Pays d'immatriculation (ISO 3166-1). */
    @Column(name = "pays_code", nullable = false, length = 2)
    private String paysCode;

    @Column(nullable = false, length = 20)
    private String immatriculation;

    @Column(length = 60)
    private String marque;

    @Column(length = 60)
    private String modele;

    private Integer annee;

    /** Charge utile (marchandise, déménagement) ou charge remorquable (remorquage), en tonnes. */
    @Column(name = "capacite_tonnes", precision = 8, scale = 2)
    private BigDecimal capaciteTonnes;

    @Column(name = "volume_m3", precision = 8, scale = 2)
    private BigDecimal volumeM3;

    /** Nombre de places passagers (bus). */
    @Column(name = "nb_places")
    private Integer nbPlaces;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "vehicule_equipement", joinColumns = @JoinColumn(name = "vehicule_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "equipement", length = 30)
    private Set<Equipement> equipements = EnumSet.noneOf(Equipement.class);

    @Column(nullable = false)
    private boolean disponible = true;

    @Column(name = "cree_le", nullable = false, updatable = false)
    private Instant creeLe;

    /** Suppression réversible : un véhicule ayant déjà fait des courses reste dans l'historique. */
    @Column(name = "supprime_le")
    private Instant supprimeLe;

    @OneToMany(mappedBy = "vehicule", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DocumentVehicule> documents = new ArrayList<>();

    @PrePersist
    void avantCreation() {
        if (creeLe == null) {
            creeLe = Instant.now();
        }
    }

    public Activite getActivite() {
        return categorie.getActivite();
    }

    public Long getId() { return id; }

    public Utilisateur getTransporteur() { return transporteur; }
    public void setTransporteur(Utilisateur transporteur) { this.transporteur = transporteur; }

    public CategorieVehicule getCategorie() { return categorie; }
    public void setCategorie(CategorieVehicule categorie) { this.categorie = categorie; }

    public String getPaysCode() { return paysCode; }
    public void setPaysCode(String paysCode) { this.paysCode = paysCode; }

    public String getImmatriculation() { return immatriculation; }
    public void setImmatriculation(String immatriculation) { this.immatriculation = immatriculation; }

    public String getMarque() { return marque; }
    public void setMarque(String marque) { this.marque = marque; }

    public String getModele() { return modele; }
    public void setModele(String modele) { this.modele = modele; }

    public Integer getAnnee() { return annee; }
    public void setAnnee(Integer annee) { this.annee = annee; }

    public BigDecimal getCapaciteTonnes() { return capaciteTonnes; }
    public void setCapaciteTonnes(BigDecimal capaciteTonnes) { this.capaciteTonnes = capaciteTonnes; }

    public BigDecimal getVolumeM3() { return volumeM3; }
    public void setVolumeM3(BigDecimal volumeM3) { this.volumeM3 = volumeM3; }

    public Integer getNbPlaces() { return nbPlaces; }
    public void setNbPlaces(Integer nbPlaces) { this.nbPlaces = nbPlaces; }

    public Set<Equipement> getEquipements() { return equipements; }

    public boolean isDisponible() { return disponible; }
    public void setDisponible(boolean disponible) { this.disponible = disponible; }

    public Instant getCreeLe() { return creeLe; }

    public Instant getSupprimeLe() { return supprimeLe; }
    public void setSupprimeLe(Instant supprimeLe) { this.supprimeLe = supprimeLe; }

    public List<DocumentVehicule> getDocuments() { return documents; }
}
