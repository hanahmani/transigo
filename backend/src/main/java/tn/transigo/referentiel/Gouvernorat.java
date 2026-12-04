package tn.transigo.referentiel;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Les 24 gouvernorats de Tunisie (zones desservies par les transporteurs). */
@Entity
@Table(name = "gouvernorat")
public class Gouvernorat {

    @Id
    @Column(length = 20)
    private String code;

    @Column(name = "nom_fr", nullable = false, length = 40)
    private String nomFr;

    @Column(name = "nom_ar", nullable = false, length = 40)
    private String nomAr;

    @Column(nullable = false)
    private int ordre;

    public String getCode() { return code; }
    public String getNomFr() { return nomFr; }
    public String getNomAr() { return nomAr; }
    public int getOrdre() { return ordre; }
}
