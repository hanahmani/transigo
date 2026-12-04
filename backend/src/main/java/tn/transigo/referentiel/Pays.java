package tn.transigo.referentiel;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Pays où la plateforme est ouverte (Tunisie, Union européenne, Royaume-Uni, Suisse, Norvège...). */
@Entity
@Table(name = "pays")
public class Pays {

    /** Code ISO 3166-1 alpha-2, ex. "TN", "FR". */
    @Id
    @Column(length = 2)
    private String code;

    @Column(name = "nom_fr", nullable = false, length = 60)
    private String nomFr;

    @Column(name = "nom_en", nullable = false, length = 60)
    private String nomEn;

    /** Indicatif téléphonique, ex. "+216". */
    @Column(nullable = false, length = 6)
    private String indicatif;

    /** Devise ISO 4217, utilisée pour les prix des prochaines étapes. */
    @Column(nullable = false, length = 3)
    private String devise;

    /** Membre de l'Union européenne (numéro de TVA intracommunautaire). */
    @Column(nullable = false)
    private boolean ue;

    @Column(nullable = false)
    private int ordre;

    @Column(nullable = false)
    private boolean actif = true;

    public String getCode() { return code; }
    public String getNomFr() { return nomFr; }
    public String getNomEn() { return nomEn; }
    public String getIndicatif() { return indicatif; }
    public String getDevise() { return devise; }
    public boolean isUe() { return ue; }
    public int getOrdre() { return ordre; }
    public boolean isActif() { return actif; }
}
