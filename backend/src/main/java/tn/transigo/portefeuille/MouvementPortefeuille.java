package tn.transigo.portefeuille;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

/** Ligne d'historique du portefeuille (montant signé : positif = crédit, négatif = débit). */
@Entity
@Table(name = "mouvement_portefeuille")
public class MouvementPortefeuille {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "portefeuille_id", nullable = false)
    private Portefeuille portefeuille;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TypeMouvement type;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal montant;

    @Column(name = "solde_apres", nullable = false, precision = 12, scale = 2)
    private BigDecimal soldeApres;

    @Column(name = "offre_id")
    private Long offreId;

    @Column(name = "auteur_id")
    private Long auteurId;

    @Column(length = 100)
    private String reference;

    private String motif;

    @Column(name = "cree_le", nullable = false)
    private Instant creeLe = Instant.now();

    protected MouvementPortefeuille() {
    }

    MouvementPortefeuille(Portefeuille p, TypeMouvement type, BigDecimal montant, Long offreId, Long auteurId,
                          String reference, String motif) {
        this.portefeuille = p;
        this.type = type;
        this.montant = montant;
        this.soldeApres = p.getSolde();
        this.offreId = offreId;
        this.auteurId = auteurId;
        this.reference = reference;
        this.motif = motif;
    }

    public Long getId() { return id; }
    public Portefeuille getPortefeuille() { return portefeuille; }
    public TypeMouvement getType() { return type; }
    public BigDecimal getMontant() { return montant; }
    public BigDecimal getSoldeApres() { return soldeApres; }
    public Long getOffreId() { return offreId; }
    public String getReference() { return reference; }
    public String getMotif() { return motif; }
    public Instant getCreeLe() { return creeLe; }
}
