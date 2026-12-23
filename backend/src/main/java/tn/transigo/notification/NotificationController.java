package tn.transigo.notification;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import tn.transigo.commun.web.Courant;
import tn.transigo.notification.NotificationService.ListeNotifications;

import java.util.Map;

/** Notifications de l'utilisateur connecté (tous les rôles). */
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @GetMapping
    public ListeNotifications lister(@AuthenticationPrincipal UserDetails user) {
        return service.lister(Courant.id(user));
    }

    /** Compteur léger, interrogé régulièrement par l'en-tête de l'application. */
    @GetMapping("/non-lues")
    public Map<String, Long> nonLues(@AuthenticationPrincipal UserDetails user) {
        return Map.of("nonLues", service.nonLues(Courant.id(user)));
    }

    @PatchMapping("/{id}/lue")
    public void marquerLue(@PathVariable Long id, @AuthenticationPrincipal UserDetails user) {
        service.marquerLue(id, Courant.id(user));
    }

    @PatchMapping("/tout-lu")
    public void toutMarquerLu(@AuthenticationPrincipal UserDetails user) {
        service.toutMarquerLu(Courant.id(user));
    }
}
