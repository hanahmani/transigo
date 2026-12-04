package tn.transigo.auth;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import tn.transigo.commun.exception.ApiException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

/**
 * Limite les tentatives de connexion : 10 échecs en 15 minutes pour un même identifiant bloquent
 * la connexion pendant le reste de la fenêtre. Stockage en mémoire (suffisant pour un seul serveur).
 */
@Component
public class TentativesConnexion {

    static final int MAX_ECHECS = 10;
    static final Duration FENETRE = Duration.ofMinutes(15);

    private final Map<String, Deque<Instant>> echecs = new ConcurrentHashMap<>();
    private final Clock clock;

    public TentativesConnexion(Clock clock) {
        this.clock = clock;
    }

    public void verifier(String cle) {
        Deque<Instant> liste = echecs.get(cle);
        if (liste == null) {
            return;
        }
        Instant limite = clock.instant().minus(FENETRE);
        liste.removeIf(i -> i.isBefore(limite));
        if (liste.size() >= MAX_ECHECS) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TROP_DE_TENTATIVES",
                    "Trop de tentatives de connexion. Réessayez dans 15 minutes.");
        }
    }

    public void echec(String cle) {
        echecs.computeIfAbsent(cle, k -> new ConcurrentLinkedDeque<>()).addLast(clock.instant());
    }

    public void succes(String cle) {
        echecs.remove(cle);
    }
}
