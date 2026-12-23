package tn.transigo.annonce;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Lance la diffusion une fois l'annonce enregistrée en base. Un échec est journalisé avec sa cause
 * mais ne remonte pas au client : son annonce est publiée et visible dans le fil des transporteurs.
 */
@Component
public class DiffusionAnnonceListener {

    private static final Logger log = LoggerFactory.getLogger(DiffusionAnnonceListener.class);

    private final DiffusionAnnonce diffusion;

    public DiffusionAnnonceListener(DiffusionAnnonce diffusion) {
        this.diffusion = diffusion;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void surPublication(AnnoncePubliee evenement) {
        try {
            int n = diffusion.diffuser(evenement.annonceId());
            log.info("Annonce {} publiée, {} transporteur(s) prévenu(s)", evenement.annonceId(), n);
        } catch (RuntimeException e) {
            log.error("Annonce {} publiée, mais les transporteurs n'ont pas pu être prévenus", evenement.annonceId(), e);
        }
    }
}
