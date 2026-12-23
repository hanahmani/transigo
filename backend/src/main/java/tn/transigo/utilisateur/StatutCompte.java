package tn.transigo.utilisateur;

/**
 * Cycle de vie d'un compte :
 * EN_ATTENTE_OTP -> (code SMS vérifié) -> ACTIF (client) ou EN_ATTENTE_VALIDATION (transporteur)
 * EN_ATTENTE_VALIDATION -> (admin) -> ACTIF ou REFUSE ; un compte peut aussi être SUSPENDU.
 */
public enum StatutCompte {
    EN_ATTENTE_OTP(false),
    EN_ATTENTE_VALIDATION(true),   // le transporteur se connecte pour compléter son dossier
    ACTIF(true),
    REFUSE(true),                  // le transporteur voit le motif et peut corriger son dossier
    SUSPENDU(false),
    SUPPRIME(false);               // supprimé à la demande de l'utilisateur (données anonymisées)

    private final boolean connexionAutorisee;

    StatutCompte(boolean connexionAutorisee) {
        this.connexionAutorisee = connexionAutorisee;
    }

    public boolean connexionAutorisee() {
        return connexionAutorisee;
    }
}
