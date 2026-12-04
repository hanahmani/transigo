package tn.transigo.utilisateur;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "utilisateur")
public class Utilisateur {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60)
    private String prenom;

    @Column(nullable = false, length = 100)
    private String nom;

    /** Facultatif : la connexion se fait par téléphone ou par email. */
    @Column(unique = true, length = 150)
    private String email;

    /** Format normalisé "+216XXXXXXXX". Obligatoire à l'inscription (seul l'admin initial n'en a pas). */
    @Column(unique = true, length = 20)
    private String telephone;

    /** Pays de l'utilisateur (ISO 3166-1), ex. "TN", "FR". */
    @Column(name = "pays_code", nullable = false, length = 2)
    private String paysCode = "TN";

    @Column(name = "telephone_verifie", nullable = false)
    private boolean telephoneVerifie;

    @Column(name = "mot_de_passe", nullable = false)
    private String motDePasse;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StatutCompte statut;

    @Column(nullable = false, length = 2)
    private String langue = "fr";

    @Column(name = "cree_le", nullable = false, updatable = false)
    private Instant creeLe;

    /** Suppression réversible (soft delete). */
    @Column(name = "supprime_le")
    private Instant supprimeLe;

    @PrePersist
    void avantCreation() {
        if (creeLe == null) {
            creeLe = Instant.now();
        }
    }

    public boolean peutSeConnecter() {
        return supprimeLe == null && statut.connexionAutorisee();
    }

    public String nomComplet() {
        return prenom + " " + nom;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getPrenom() { return prenom; }
    public void setPrenom(String prenom) { this.prenom = prenom; }

    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getTelephone() { return telephone; }
    public void setTelephone(String telephone) { this.telephone = telephone; }

    public String getPaysCode() { return paysCode; }
    public void setPaysCode(String paysCode) { this.paysCode = paysCode; }

    public boolean isTelephoneVerifie() { return telephoneVerifie; }
    public void setTelephoneVerifie(boolean telephoneVerifie) { this.telephoneVerifie = telephoneVerifie; }

    public String getMotDePasse() { return motDePasse; }
    public void setMotDePasse(String motDePasse) { this.motDePasse = motDePasse; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }

    public StatutCompte getStatut() { return statut; }
    public void setStatut(StatutCompte statut) { this.statut = statut; }

    public String getLangue() { return langue; }
    public void setLangue(String langue) { this.langue = langue; }

    public Instant getCreeLe() { return creeLe; }
    public void setCreeLe(Instant creeLe) { this.creeLe = creeLe; }

    public Instant getSupprimeLe() { return supprimeLe; }
    public void setSupprimeLe(Instant supprimeLe) { this.supprimeLe = supprimeLe; }
}
