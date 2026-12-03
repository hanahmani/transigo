package tn.transigo.flotte.document;

/** Documents obligatoires pour qu'un véhicule puisse être proposé dans une offre. */
public enum TypeDocument {
    CARTE_GRISE(false),
    ASSURANCE(true),
    VISITE_TECHNIQUE(true);

    private final boolean expirationObligatoire;

    TypeDocument(boolean expirationObligatoire) {
        this.expirationObligatoire = expirationObligatoire;
    }

    public boolean isExpirationObligatoire() {
        return expirationObligatoire;
    }
}
