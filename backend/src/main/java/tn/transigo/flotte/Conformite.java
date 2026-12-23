package tn.transigo.flotte;

import tn.transigo.flotte.document.DocumentVehicule;
import tn.transigo.flotte.document.StatutDocument;
import tn.transigo.flotte.document.TypeDocument;

import java.time.LocalDate;
import java.util.Collection;
import java.util.EnumMap;
import java.util.Map;

/**
 * Règles de conformité des véhicules, calculées à la volée à partir des documents.
 * Un véhicule n'est "utilisable" dans une offre que s'il est disponible et que ses documents sont valides.
 */
public final class Conformite {

    /** Nombre de jours avant l'expiration à partir duquel on alerte le transporteur. */
    public static final int JOURS_ALERTE = 30;

    public enum EtatDocument { MANQUANT, EN_ATTENTE, REFUSE, EXPIRE, EXPIRE_BIENTOT, VALIDE }

    /** EN_VERIFICATION : les trois documents sont envoyés, au moins un attend la validation de l'équipe. */
    public enum EtatVehicule { CONFORME, EXPIRE_BIENTOT, EN_VERIFICATION, A_COMPLETER, NON_CONFORME }

    private Conformite() {
    }

    public static EtatDocument etatDocument(DocumentVehicule doc, LocalDate aujourdhui) {
        if (doc == null) {
            return EtatDocument.MANQUANT;
        }
        LocalDate expiration = doc.getDateExpiration();
        if (expiration != null && expiration.isBefore(aujourdhui)) {
            return EtatDocument.EXPIRE;
        }
        if (doc.getStatut() == StatutDocument.REFUSE) {
            return EtatDocument.REFUSE;
        }
        if (doc.getStatut() == StatutDocument.EN_ATTENTE) {
            return EtatDocument.EN_ATTENTE;
        }
        if (expiration != null && !expiration.isAfter(aujourdhui.plusDays(JOURS_ALERTE))) {
            return EtatDocument.EXPIRE_BIENTOT;
        }
        return EtatDocument.VALIDE;
    }

    public static EtatVehicule etatVehicule(Collection<DocumentVehicule> documents, LocalDate aujourdhui) {
        Map<TypeDocument, DocumentVehicule> parType = new EnumMap<>(TypeDocument.class);
        documents.forEach(d -> parType.put(d.getType(), d));

        boolean nonConforme = false;
        boolean aCompleter = false;
        boolean enVerification = false;
        boolean expireBientot = false;

        for (TypeDocument type : TypeDocument.values()) {
            switch (etatDocument(parType.get(type), aujourdhui)) {
                case EXPIRE, REFUSE -> nonConforme = true;
                case MANQUANT -> aCompleter = true;
                case EN_ATTENTE -> enVerification = true;
                case EXPIRE_BIENTOT -> expireBientot = true;
                case VALIDE -> { }
            }
        }
        if (nonConforme) return EtatVehicule.NON_CONFORME;
        if (aCompleter) return EtatVehicule.A_COMPLETER;
        if (enVerification) return EtatVehicule.EN_VERIFICATION;
        if (expireBientot) return EtatVehicule.EXPIRE_BIENTOT;
        return EtatVehicule.CONFORME;
    }

    /** Règle métier : seul un véhicule disponible et en règle peut être proposé dans une offre (étape 4). */
    public static boolean estUtilisable(Vehicule vehicule, LocalDate aujourdhui) {
        EtatVehicule etat = etatVehicule(vehicule.getDocuments(), aujourdhui);
        return vehicule.isDisponible() && vehicule.getSupprimeLe() == null
                && (etat == EtatVehicule.CONFORME || etat == EtatVehicule.EXPIRE_BIENTOT);
    }
}
