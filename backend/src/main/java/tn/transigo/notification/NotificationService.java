package tn.transigo.notification;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.commun.exception.ApiException;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;

/**
 * Notifications dans l'application. Étapes suivantes possibles : envoi par SMS, e-mail ou notification push
 * (application mobile) à partir des mêmes événements.
 */
@Service
@Transactional
public class NotificationService {

    public record NotificationDto(Long id, TypeNotification type, Map<String, String> donnees, String lien,
                                  boolean lue, Instant creeLe) {
        static NotificationDto from(Notification n) {
            return new NotificationDto(n.getId(), n.getType(), n.getDonnees(), n.getLien(), n.isLue(), n.getCreeLe());
        }
    }

    public record ListeNotifications(List<NotificationDto> notifications, long nonLues) {
    }

    private final NotificationRepository repository;

    public NotificationService(NotificationRepository repository) {
        this.repository = repository;
    }

    public void notifier(Long utilisateurId, TypeNotification type, Map<String, String> donnees, String lien) {
        repository.save(new Notification(utilisateurId, type, donnees, lien));
    }

    public void notifierTous(Collection<Long> utilisateurs, TypeNotification type, Map<String, String> donnees, String lien) {
        repository.saveAll(utilisateurs.stream().map(id -> new Notification(id, type, donnees, lien)).toList());
    }

    @Transactional(readOnly = true)
    public ListeNotifications lister(Long utilisateurId) {
        var page = repository.findByUtilisateurIdOrderByCreeLeDesc(utilisateurId, PageRequest.of(0, 50));
        return new ListeNotifications(page.getContent().stream().map(NotificationDto::from).toList(),
                repository.countByUtilisateurIdAndLueFalse(utilisateurId));
    }

    @Transactional(readOnly = true)
    public long nonLues(Long utilisateurId) {
        return repository.countByUtilisateurIdAndLueFalse(utilisateurId);
    }

    public void marquerLue(Long id, Long utilisateurId) {
        repository.findByIdAndUtilisateurId(id, utilisateurId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Notification introuvable"))
                .setLue(true);
    }

    public void toutMarquerLu(Long utilisateurId) {
        repository.toutMarquerLu(utilisateurId);
    }
}
