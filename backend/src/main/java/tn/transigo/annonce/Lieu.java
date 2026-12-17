package tn.transigo.annonce;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.math.BigDecimal;

/** Adresse choisie sur la carte, avec ses coordonnées GPS. */
@Embeddable
public class Lieu {

    @Column(nullable = false)
    private String adresse;

    @Column(nullable = false, length = 2)
    private String pays;

    @Column(nullable = false, precision = 9, scale = 6)
    private BigDecimal lat;

    @Column(nullable = false, precision = 9, scale = 6)
    private BigDecimal lng;

    protected Lieu() {
    }

    public Lieu(String adresse, String pays, BigDecimal lat, BigDecimal lng) {
        this.adresse = adresse;
        this.pays = pays;
        this.lat = lat;
        this.lng = lng;
    }

    public String getAdresse() { return adresse; }
    public String getPays() { return pays; }
    public BigDecimal getLat() { return lat; }
    public BigDecimal getLng() { return lng; }
}
