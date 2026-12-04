package tn.transigo.referentiel;

import jakarta.persistence.*;

/** Catégorie de véhicule rattachée à une activité (ex. "Camion moyen" pour la marchandise). */
@Entity
@Table(name = "categorie_vehicule")
public class CategorieVehicule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String code;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Activite activite;

    @Column(name = "libelle_fr", nullable = false, length = 80)
    private String libelleFr;

    @Column(name = "libelle_ar", nullable = false, length = 80)
    private String libelleAr;

    @Column(name = "libelle_en", nullable = false, length = 80)
    private String libelleEn;

    @Column(name = "capacite_fr", length = 60)
    private String capaciteFr;

    @Column(name = "capacite_ar", length = 60)
    private String capaciteAr;

    @Column(name = "capacite_en", length = 60)
    private String capaciteEn;

    /** Nom de l'icône affichée par le frontend. */
    @Column(nullable = false, length = 30)
    private String icone;

    @Column(nullable = false)
    private int ordre;

    @Column(nullable = false)
    private boolean actif = true;

    public Long getId() { return id; }
    public String getCode() { return code; }
    public Activite getActivite() { return activite; }
    public String getLibelleFr() { return libelleFr; }
    public String getLibelleAr() { return libelleAr; }
    public String getCapaciteFr() { return capaciteFr; }
    public String getCapaciteAr() { return capaciteAr; }
    public String getLibelleEn() { return libelleEn; }
    public String getCapaciteEn() { return capaciteEn; }
    public String getIcone() { return icone; }
    public int getOrdre() { return ordre; }
    public boolean isActif() { return actif; }
}
