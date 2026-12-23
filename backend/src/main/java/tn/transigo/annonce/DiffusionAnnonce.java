package tn.transigo.annonce;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.notification.NotificationService;
import tn.transigo.notification.TypeNotification;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Prévient les seuls transporteurs dont la flotte et les zones correspondent à une nouvelle annonce. */
@Service
public class DiffusionAnnonce {

    private final AnnonceRepository annonces;
    private final Compatibilite compatibilite;
    private final NotificationService notifications;

    public DiffusionAnnonce(AnnonceRepository annonces, Compatibilite compatibilite, NotificationService notifications) {
        this.annonces = annonces;
        this.compatibilite = compatibilite;
        this.notifications = notifications;
    }

    /** Transaction séparée de la publication. Renvoie le nombre de transporteurs prévenus. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public int diffuser(Long annonceId) {
        Annonce a = annonces.findWithDetailsById(annonceId).orElseThrow();
        List<Long> destinataires = compatibilite.transporteursCompatibles(a);
        Map<String, String> donnees = new HashMap<>(Map.of(
                "annonce", a.getId().toString(), "activite", a.getActivite().name(),
                "depart", ville(a.getDepart()), "date", a.getDateTransport().toString()));
        // Un dépannage sur place n'a pas d'arrivée : l'annonce garde le lieu de départ dans les deux champs
        DetailsAnnonce.Remorquage remorquage = a.getDetails().remorquage();
        if (remorquage == null || remorquage.service() != Listes.ServiceRemorquage.DEPANNAGE_SUR_PLACE) {
            donnees.put("arrivee", ville(a.getArrivee()));
        }
        notifications.notifierTous(destinataires, TypeNotification.NOUVELLE_ANNONCE, donnees,
                "/transporteur/demandes/" + a.getId());
        return destinataires.size();
    }

    /** Premier élément de l'adresse après la rue (souvent la ville), pour le texte des notifications. */
    private static String ville(Lieu l) {
        String[] parties = l.getAdresse().split(",");
        return (parties.length > 1 ? parties[1] : parties[0]).trim();
    }
}
