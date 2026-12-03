package tn.transigo.transporteur.document;

/**
 * Documents personnels du transporteur. La carte grise et l'assurance, liées à chaque véhicule,
 * seront demandées à l'étape flotte.
 */
public enum TypeDocumentTransporteur {
    CIN(false, false),
    PERMIS(false, false),
    AUTORISATION_TRANSPORT(true, false),
    REGISTRE_COMMERCE(false, true);

    private final boolean expirationObligatoire;
    private final boolean societeSeulement;

    TypeDocumentTransporteur(boolean expirationObligatoire, boolean societeSeulement) {
        this.expirationObligatoire = expirationObligatoire;
        this.societeSeulement = societeSeulement;
    }

    public boolean isExpirationObligatoire() {
        return expirationObligatoire;
    }

    /** Le document est-il exigé pour ce transporteur ? */
    public boolean requisPour(boolean societe) {
        return !societeSeulement || societe;
    }
}
