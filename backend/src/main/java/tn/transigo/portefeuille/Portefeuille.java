package tn.transigo.portefeuille;

import jakarta.persistence.*;

import java.math.BigDecimal;

/** Solde prépayé d'un transporteur dans une devise (TND, EUR…). */
@Entity
@Table(name = "portefeuille")
public class Portefeuille {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "transporteur_id", nullable = false)
    private Long transporteurId;

    @Column(nullable = false, length = 3)
    private String devise;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal solde = BigDecimal.ZERO;

    protected Portefeuille() {
    }

    public Portefeuille(Long transporteurId, String devise) {
        this.transporteurId = transporteurId;
        this.devise = devise;
    }

    public Long getId() { return id; }
    public Long getTransporteurId() { return transporteurId; }
    public String getDevise() { return devise; }
    public BigDecimal getSolde() { return solde; }
    void setSolde(BigDecimal solde) { this.solde = solde; }
}
