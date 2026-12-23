package tn.transigo.notification;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

/** Notification dans l'application. Le texte est construit par le frontend à partir du type et des données. */
@Entity
@Table(name = "notification")
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "utilisateur_id", nullable = false)
    private Long utilisateurId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private TypeNotification type;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "json")
    private Map<String, String> donnees = new HashMap<>();

    private String lien;

    @Column(nullable = false)
    private boolean lue;

    @Column(name = "cree_le", nullable = false)
    private Instant creeLe = Instant.now();

    protected Notification() {
    }

    public Notification(Long utilisateurId, TypeNotification type, Map<String, String> donnees, String lien) {
        this.utilisateurId = utilisateurId;
        this.type = type;
        this.donnees = new HashMap<>(donnees);
        this.lien = lien;
    }

    public Long getId() { return id; }
    public Long getUtilisateurId() { return utilisateurId; }
    public TypeNotification getType() { return type; }
    public Map<String, String> getDonnees() { return donnees; }
    public String getLien() { return lien; }
    public boolean isLue() { return lue; }
    public void setLue(boolean lue) { this.lue = lue; }
    public Instant getCreeLe() { return creeLe; }
}
