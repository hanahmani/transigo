package tn.transigo.transporteur.document;

/**
 * Documents du transporteur, valables quel que soit le pays :
 * pièce d'identité (CIN, carte d'identité ou passeport), permis de conduire,
 * licence ou autorisation de transport, extrait du registre du commerce (sociétés).
 * La carte grise et l'assurance sont demandées pour chaque véhicule, dans la flotte.
 */
public enum TypeDocumentTransporteur {
    PIECE_IDENTITE(false, false),
    PERMIS(false, false),
    LICENCE_TRANSPORT(true, false),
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
