package tn.transigo.annonce;

import tn.transigo.referentiel.Activite;

/**
 * Listes fermées des formulaires d'annonce. Les libellés (FR / EN) sont dans les traductions du frontend.
 * Une future étape « listes de référence » pourra les rendre administrables.
 */
public final class Listes {

    private Listes() {
    }

    // ---------- Fret ----------

    public enum NatureMarchandise {
        COLIS_PALETTES, ALIMENTAIRE, MATERIAUX_CONSTRUCTION, PRODUITS_CHIMIQUES, PIECES_RECHANGE,
        MARCHANDISE_GENERALE, REFRIGEREE, DANGEREUSE_ADR, GRANDE_VALEUR, VRAC_SOLIDE, VRAC_LIQUIDE
    }

    public enum Conditionnement { PALETTES, CARTONS, SACS, FUTS_BIDONS, VRAC, PIECES_UNITAIRES, AUTRE }

    public enum OptionMarchandise {
        HAYON, QUAI_CHARGEMENT, CHARIOT_ELEVATEUR, PALETTISE, FRAGILE, ADR, TEMPERATURE_DIRIGEE
    }

    // ---------- Déménagement ----------

    public enum TypeBiens { QUELQUES_MEUBLES, STUDIO, DEUX_PIECES, TROIS_PIECES, QUATRE_PIECES_PLUS, MAISON, BUREAU }

    /** Ce qui est déménagé (plusieurs choix). */
    public enum ContenuDemenagement { CARTONS_EFFETS, MEUBLES, ELECTROMENAGER, MATERIEL_BUREAU, FRAGILE_OEUVRES }

    public enum OptionDemenagement { PORTEURS, MONTE_MEUBLE, DEMONTAGE_REMONTAGE, CARTONS_EMBALLAGE, OBJETS_LOURDS_FRAGILES }

    // ---------- Remorquage ----------

    public enum ServiceRemorquage {
        /** Le véhicule est emmené au garage. */
        REMORQUAGE,
        /** Intervention sur place (batterie, roue…) : pas de lieu d'arrivée. */
        DEPANNAGE_SUR_PLACE,
        /** Transport d'un véhicule roulant (achat, convoyage). */
        TRANSPORT_VEHICULE
    }

    /** Véhicules et engins : voitures, mais aussi matériel agricole et de chantier. */
    public enum VehiculeRemorque {
        VOITURE, SUV_4X4, UTILITAIRE, MOTO, CAMPING_CAR, POIDS_LOURD,
        TRACTEUR_AGRICOLE, ENGIN_BTP, CHARIOT_ELEVATEUR, GROUPE_ELECTROGENE, NACELLE
    }

    public enum ContrainteRemorquage {
        /** Boîte automatique, 4x4 ou électrique : plateau intégral obligatoire. */
        PLATEAU_INTEGRAL,
        ROUES_BLOQUEES_SANS_CLE,
        /** Parking en sous-sol (hauteur inférieure à 2 m). */
        SOUS_SOL,
        ACCIDENTE
    }

    // ---------- Bus ----------

    public enum TypeVoyage {
        TRANSFERT, NAVETTE_URBAINE, INTERURBAIN, EXCURSION, EVENEMENT, VOYAGE_ORGANISE,
        PERSONNEL_ENTREPRISE, TRANSPORT_SCOLAIRE, AUTRE
    }

    public enum OptionBus {
        ATTENTE_SUR_PLACE, BAGAGES_VOLUMINEUX, CLIMATISATION, CHAUFFAGE, WIFI_MULTIMEDIA, ACCES_PMR, SORTIE_SCOLAIRE
    }

    /** Utilisé par les messages d'erreur. */
    public static String nom(Activite a) {
        return switch (a) {
            case MARCHANDISE -> "marchandise";
            case DEMENAGEMENT -> "déménagement";
            case REMORQUAGE -> "remorquage";
            case BUS -> "location de bus";
        };
    }
}
