package tn.transigo.auth.refresh;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.utilisateur.Utilisateur;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Gestion des refresh tokens :
 * - token aléatoire opaque (pas un JWT), seul son hachage est stocké en base ;
 * - rotation : chaque utilisation révoque l'ancien token et en délivre un nouveau ;
 * - détection de vol : si un token déjà révoqué est réutilisé, toutes les sessions de l'utilisateur sont fermées.
 */
@Service
public class RefreshTokenService {

    private static final Logger log = LoggerFactory.getLogger(RefreshTokenService.class);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final RefreshTokenRepository repository;
    private final Duration duree;

    public RefreshTokenService(RefreshTokenRepository repository,
                               @Value("${app.jwt.refresh-expiration-days}") long jours) {
        this.repository = repository;
        this.duree = Duration.ofDays(jours);
    }

    public record Rotation(Utilisateur utilisateur, String refreshToken) {
    }

    /** Crée un refresh token et renvoie sa valeur en clair (à placer dans le cookie). */
    @Transactional
    public String creer(Utilisateur utilisateur) {
        byte[] octets = new byte[64];
        RANDOM.nextBytes(octets);
        String brut = Base64.getUrlEncoder().withoutPadding().encodeToString(octets);

        RefreshToken rt = new RefreshToken();
        rt.setUtilisateur(utilisateur);
        rt.setTokenHash(hacher(brut));
        rt.setExpireLe(Instant.now().plus(duree));
        repository.save(rt);
        return brut;
    }

    /** Vérifie le token, le révoque et en délivre un nouveau (rotation). */
    @Transactional(noRollbackFor = ApiException.class)
    public Rotation renouveler(String brut) {
        RefreshToken rt = repository.findByTokenHash(hacher(brut))
                .orElseThrow(RefreshTokenService::sessionExpiree);
        Utilisateur utilisateur = rt.getUtilisateur();

        if (rt.isRevoque()) {
            // Un token déjà utilisé revient : il a probablement été volé
            repository.revoquerTous(utilisateur.getId());
            log.warn("Réutilisation d'un refresh token révoqué pour l'utilisateur {} : toutes ses sessions sont fermées",
                    utilisateur.getId());
            throw sessionExpiree();
        }
        rt.setRevoque(true);
        if (rt.estExpire() || !utilisateur.peutSeConnecter()) {
            throw sessionExpiree();
        }
        return new Rotation(utilisateur, creer(utilisateur));
    }

    @Transactional
    public void revoquer(String brut) {
        repository.findByTokenHash(hacher(brut)).ifPresent(rt -> rt.setRevoque(true));
    }

    /** À utiliser par exemple lors d'un changement de mot de passe ou de la désactivation d'un compte. */
    @Transactional
    public void revoquerTous(Long utilisateurId) {
        repository.revoquerTous(utilisateurId);
    }

    /** Nettoyage quotidien (3 h du matin) des tokens expirés depuis plus d'un jour. */
    @Scheduled(cron = "0 0 3 * * *")
    @Transactional
    public void nettoyer() {
        int supprimes = repository.supprimerExpiresAvant(Instant.now().minus(Duration.ofDays(1)));
        if (supprimes > 0) {
            log.info("{} refresh tokens expirés supprimés", supprimes);
        }
    }

    public Duration getDuree() {
        return duree;
    }

    static String hacher(String brut) {
        try {
            MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(sha256.digest(brut.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponible", e);
        }
    }

    private static ApiException sessionExpiree() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "Session expirée, veuillez vous reconnecter");
    }
}
