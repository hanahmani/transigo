package tn.transigo.notification;

/** Événements notifiés dans l'application (textes FR / EN / AR dans le frontend : notifications.types.*). */
public enum TypeNotification {
    // Transporteur
    NOUVELLE_ANNONCE, OFFRE_ACCEPTEE, OFFRE_REFUSEE, COURSE_ANNULEE,
    COMPTE_VALIDE, COMPTE_REFUSE, DOCUMENT_VEHICULE_VALIDE, DOCUMENT_VEHICULE_REFUSE, SOLDE_MODIFIE,
    // Client
    OFFRE_RECUE, OFFRE_RETIREE, COURSE_DEMARREE, COURSE_LIVREE, ANNONCE_EXPIREE, ANNONCE_RETIREE
}
