package tn.transigo.flotte;

import tn.transigo.referentiel.Activite;

import java.util.EnumSet;
import java.util.Set;

/**
 * Équipements d'un véhicule. Chacun n'a de sens que pour certaines activités ;
 * ils serviront à proposer les annonces compatibles (ex. une annonce "hayon obligatoire").
 */
public enum Equipement {
    // Marchandise
    HAYON_ELEVATEUR(Activite.MARCHANDISE, Activite.DEMENAGEMENT),
    CHARIOT_EMBARQUE(Activite.MARCHANDISE),
    GROUPE_FRIGORIFIQUE(Activite.MARCHANDISE),
    EQUIPEMENT_ADR(Activite.MARCHANDISE),
    SANGLES_ARRIMAGE(Activite.MARCHANDISE, Activite.DEMENAGEMENT),
    // Déménagement
    MONTE_MEUBLE(Activite.DEMENAGEMENT),
    COUVERTURES_PROTECTION(Activite.DEMENAGEMENT),
    DIABLE(Activite.DEMENAGEMENT),
    // Remorquage
    PLATEAU_INTEGRAL(Activite.REMORQUAGE),
    TREUIL(Activite.REMORQUAGE),
    CHARIOTS_DEPLACEMENT(Activite.REMORQUAGE),
    // Bus
    CLIMATISATION(Activite.BUS),
    WIFI(Activite.BUS),
    ACCES_PMR(Activite.BUS),
    SOUTE_BAGAGES(Activite.BUS),
    MULTIMEDIA(Activite.BUS);

    private final Set<Activite> activites;

    Equipement(Activite premiere, Activite... autres) {
        this.activites = EnumSet.of(premiere, autres);
    }

    public boolean concerne(Activite activite) {
        return activites.contains(activite);
    }

    public Set<Activite> getActivites() {
        return activites;
    }
}
