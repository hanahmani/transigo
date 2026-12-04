package tn.transigo.auth.otp;

/**
 * Envoi de SMS. En développement : ConsoleSmsGateway (le message s'affiche dans la console).
 * En production : ajouter une implémentation pour le fournisseur choisi
 * et l'activer avec app.sms.fournisseur=<nom>.
 */
public interface SmsGateway {

    void envoyer(String telephone, String message);
}
