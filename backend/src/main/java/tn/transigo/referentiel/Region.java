package tn.transigo.referentiel;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Subdivision d'un pays, pour préciser les zones desservies (ex. les 24 gouvernorats tunisiens).
 * Un pays sans régions est desservi en entier.
 */
@Entity
@Table(name = "region")
public class Region {

    @Id
    @Column(length = 30)
    private String code;

    @Column(name = "pays_code", nullable = false, length = 2)
    private String paysCode;

    @Column(name = "nom_fr", nullable = false, length = 60)
    private String nomFr;

    @Column(name = "nom_en", nullable = false, length = 60)
    private String nomEn;

    @Column(nullable = false)
    private int ordre;

    public String getCode() { return code; }
    public String getPaysCode() { return paysCode; }
    public String getNomFr() { return nomFr; }
    public String getNomEn() { return nomEn; }
    public int getOrdre() { return ordre; }
}
