package tn.transigo.flotte.document;

/**
 * Documents obligatoires pour qu'un véhicule puisse être proposé dans une offre,
 * avec des noms valables dans tous les pays :
 * certificat d'immatriculation (carte grise), attestation d'assurance, contrôle technique (visite technique).
 */
public enum TypeDocument {
    CERTIFICAT_IMMATRICULATION(false),
    ASSURANCE(true),
    CONTROLE_TECHNIQUE(true);

    private final boolean expirationObligatoire;

    TypeDocument(boolean expirationObligatoire) {
        this.expirationObligatoire = expirationObligatoire;
    }

    public boolean isExpirationObligatoire() {
        return expirationObligatoire;
    }
}
