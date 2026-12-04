package tn.transigo.auth.otp;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Mode développement : aucun SMS n'est envoyé, le message (avec le code) est écrit dans la console du backend. */
@Component
@ConditionalOnProperty(prefix = "app.sms", name = "fournisseur", havingValue = "console", matchIfMissing = true)
public class ConsoleSmsGateway implements SmsGateway {

    private static final Logger log = LoggerFactory.getLogger(ConsoleSmsGateway.class);

    @Override
    public void envoyer(String telephone, String message) {
        log.warn("""

                ==================== SMS (mode développement) ====================
                À : {}
                {}
                ==================================================================""", telephone, message);
    }
}
