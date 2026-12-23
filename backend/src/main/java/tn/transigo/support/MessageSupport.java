package tn.transigo.support;

import jakarta.persistence.*;

import java.time.Instant;

/** Message envoyé au support depuis le formulaire de contact (par un visiteur ou un utilisateur connecté). */
@Entity
@Table(name = "message_support")
public class MessageSupport {

    public enum Statut { NOUVEAU, TRAITE }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "utilisateur_id")
    private Long utilisateurId;

    @Column(nullable = false, length = 120)
    private String nom;

    /** Téléphone ou e-mail pour répondre. */
    @Column(nullable = false, length = 150)
    private String contact;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private SujetMessage sujet;

    @Column(nullable = false, length = 2000)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Statut statut = Statut.NOUVEAU;

    @Column(name = "note_admin", length = 1000)
    private String noteAdmin;

    @Column(name = "cree_le", nullable = false)
    private Instant creeLe = Instant.now();

    @Column(name = "traite_le")
    private Instant traiteLe;

    public Long getId() { return id; }
    public Long getUtilisateurId() { return utilisateurId; }
    public void setUtilisateurId(Long utilisateurId) { this.utilisateurId = utilisateurId; }
    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
    public String getContact() { return contact; }
    public void setContact(String contact) { this.contact = contact; }
    public SujetMessage getSujet() { return sujet; }
    public void setSujet(SujetMessage sujet) { this.sujet = sujet; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public Statut getStatut() { return statut; }
    public void setStatut(Statut statut) { this.statut = statut; }
    public String getNoteAdmin() { return noteAdmin; }
    public void setNoteAdmin(String noteAdmin) { this.noteAdmin = noteAdmin; }
    public Instant getCreeLe() { return creeLe; }
    public Instant getTraiteLe() { return traiteLe; }
    public void setTraiteLe(Instant traiteLe) { this.traiteLe = traiteLe; }
}
