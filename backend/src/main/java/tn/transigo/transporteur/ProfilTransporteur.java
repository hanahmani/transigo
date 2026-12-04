package tn.transigo.transporteur;

import jakarta.persistence.*;
import tn.transigo.referentiel.Activite;
import tn.transigo.referentiel.CategorieVehicule;
import tn.transigo.referentiel.Gouvernorat;
import tn.transigo.utilisateur.Utilisateur;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

/** Informations professionnelles du transporteur (une ligne par compte transporteur). */
@Entity
@Table(name = "profil_transporteur")
public class ProfilTransporteur {

    @Id
    @Column(name = "utilisateur_id")
    private Long utilisateurId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "utilisateur_id")
    private Utilisateur utilisateur;

    private String adresse;

    @Column(length = 80)
    private String ville;

    @Column(name = "code_postal", length = 10)
    private String codePostal;

    @Column(nullable = false)
    private boolean societe;

    @Column(name = "raison_sociale", length = 150)
    private String raisonSociale;

    @Column(name = "matricule_fiscal", length = 30)
    private String matriculeFiscal;

    @Column(name = "registre_commerce", length = 50)
    private String registreCommerce;

    @Column(length = 20)
    private String fax;

    @Column(name = "responsable_administratif", length = 120)
    private String responsableAdministratif;

    @Column(name = "motif_refus")
    private String motifRefus;

    @Column(name = "valide_le")
    private Instant valideLe;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "transporteur_activite", joinColumns = @JoinColumn(name = "utilisateur_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "activite", length = 20)
    private Set<Activite> activites = new HashSet<>();

    @ManyToMany
    @JoinTable(name = "transporteur_zone",
            joinColumns = @JoinColumn(name = "utilisateur_id"),
            inverseJoinColumns = @JoinColumn(name = "gouvernorat_code"))
    private Set<Gouvernorat> zones = new HashSet<>();

    /** Véhicule(s) principal(aux) choisi(s) à l'inscription ; la flotte détaillée viendra à l'étape flotte. */
    @ManyToMany
    @JoinTable(name = "transporteur_categorie",
            joinColumns = @JoinColumn(name = "utilisateur_id"),
            inverseJoinColumns = @JoinColumn(name = "categorie_id"))
    private Set<CategorieVehicule> categories = new HashSet<>();

    public Long getUtilisateurId() { return utilisateurId; }

    public Utilisateur getUtilisateur() { return utilisateur; }
    public void setUtilisateur(Utilisateur utilisateur) { this.utilisateur = utilisateur; }

    public String getAdresse() { return adresse; }
    public void setAdresse(String adresse) { this.adresse = adresse; }

    public String getVille() { return ville; }
    public void setVille(String ville) { this.ville = ville; }

    public String getCodePostal() { return codePostal; }
    public void setCodePostal(String codePostal) { this.codePostal = codePostal; }

    public boolean isSociete() { return societe; }
    public void setSociete(boolean societe) { this.societe = societe; }

    public String getRaisonSociale() { return raisonSociale; }
    public void setRaisonSociale(String raisonSociale) { this.raisonSociale = raisonSociale; }

    public String getMatriculeFiscal() { return matriculeFiscal; }
    public void setMatriculeFiscal(String matriculeFiscal) { this.matriculeFiscal = matriculeFiscal; }

    public String getRegistreCommerce() { return registreCommerce; }
    public void setRegistreCommerce(String registreCommerce) { this.registreCommerce = registreCommerce; }

    public String getFax() { return fax; }
    public void setFax(String fax) { this.fax = fax; }

    public String getResponsableAdministratif() { return responsableAdministratif; }
    public void setResponsableAdministratif(String responsableAdministratif) { this.responsableAdministratif = responsableAdministratif; }

    public String getMotifRefus() { return motifRefus; }
    public void setMotifRefus(String motifRefus) { this.motifRefus = motifRefus; }

    public Instant getValideLe() { return valideLe; }
    public void setValideLe(Instant valideLe) { this.valideLe = valideLe; }

    public Set<Activite> getActivites() { return activites; }
    public Set<Gouvernorat> getZones() { return zones; }
    public Set<CategorieVehicule> getCategories() { return categories; }
}
