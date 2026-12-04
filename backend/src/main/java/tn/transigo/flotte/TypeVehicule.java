package tn.transigo.flotte;

import jakarta.persistence.*;

/** Catégorie de véhicule (camion plateau, frigorifique, ...), gérée par l'administrateur. */
@Entity
@Table(name = "type_vehicule")
public class TypeVehicule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String libelle;

    @Column(length = 255)
    private String description;

    @Column(nullable = false)
    private boolean actif = true;

    public Long getId() { return id; }

    public String getLibelle() { return libelle; }
    public void setLibelle(String libelle) { this.libelle = libelle; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public boolean isActif() { return actif; }
    public void setActif(boolean actif) { this.actif = actif; }
}
