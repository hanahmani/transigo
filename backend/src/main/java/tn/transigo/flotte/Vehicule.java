package tn.transigo.flotte;

import jakarta.persistence.*;
import tn.transigo.flotte.document.DocumentVehicule;
import tn.transigo.utilisateur.Utilisateur;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "vehicule")
public class Vehicule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "transporteur_id", nullable = false)
    private Utilisateur transporteur;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "type_vehicule_id", nullable = false)
    private TypeVehicule type;

    @Column(nullable = false, unique = true, length = 20)
    private String immatriculation;

    @Column(length = 60)
    private String marque;

    @Column(length = 60)
    private String modele;

    private Integer annee;

    @Column(name = "capacite_tonnes", nullable = false, precision = 8, scale = 2)
    private BigDecimal capaciteTonnes;

    @Column(name = "volume_m3", precision = 8, scale = 2)
    private BigDecimal volumeM3;

    @Column(nullable = false)
    private boolean disponible = true;

    @Column(name = "cree_le", nullable = false, updatable = false)
    private Instant creeLe;

    @OneToMany(mappedBy = "vehicule", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DocumentVehicule> documents = new ArrayList<>();

    @PrePersist
    void avantCreation() {
        if (creeLe == null) {
            creeLe = Instant.now();
        }
    }

    public Long getId() { return id; }

    public Utilisateur getTransporteur() { return transporteur; }
    public void setTransporteur(Utilisateur transporteur) { this.transporteur = transporteur; }

    public TypeVehicule getType() { return type; }
    public void setType(TypeVehicule type) { this.type = type; }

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

    public boolean isDisponible() { return disponible; }
    public void setDisponible(boolean disponible) { this.disponible = disponible; }

    public Instant getCreeLe() { return creeLe; }

    public List<DocumentVehicule> getDocuments() { return documents; }
}
