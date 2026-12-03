package tn.transigo.auth.otp;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.commun.exception.ApiException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;

/**
 * Codes de vérification par SMS :
 * - 6 chiffres, valables 5 minutes, 5 essais au maximum ;
 * - 5 SMS par numéro et par 24 h, 2 minutes minimum entre deux envois ;
 * - 20 SMS par adresse IP et par 24 h (protection contre l'envoi massif).
 */
@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);
    private static final SecureRandom RANDOM = new SecureRandom();

    public static final Duration VALIDITE = Duration.ofMinutes(5);
    public static final Duration DELAI_RENVOI = Duration.ofMinutes(2);
    public static final int MAX_TENTATIVES = 5;
    public static final int MAX_PAR_JOUR = 5;
    public static final int MAX_PAR_IP_PAR_JOUR = 20;

    private final OtpCodeRepository repository;
    private final SmsGateway sms;
    private final Clock clock;

    public OtpService(OtpCodeRepository repository, SmsGateway sms, Clock clock) {
        this.repository = repository;
        this.sms = sms;
        this.clock = clock;
    }

    /** Envoie un nouveau code et renvoie le délai (en secondes) avant de pouvoir en redemander un. */
    @Transactional(noRollbackFor = ApiException.class)
    public long envoyer(String telephone, ObjetOtp objet, String ip) {
        Instant maintenant = clock.instant();
        Instant il24h = maintenant.minus(Duration.ofHours(24));

        repository.findFirstByTelephoneOrderByCreeLeDesc(telephone).ifPresent(dernier -> {
            long attente = Duration.between(maintenant, dernier.getCreeLe().plus(DELAI_RENVOI)).toSeconds();
            if (attente > 0) {
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "ATTENTE_RENVOI",
                        "Veuillez patienter " + attente + " secondes avant de demander un nouveau code.");
            }
        });
        if (repository.countByTelephoneAndCreeLeAfter(telephone, il24h) >= MAX_PAR_JOUR) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "LIMITE_SMS",
                    "Limite de 5 SMS par jour atteinte pour ce numéro. Réessayez demain.");
        }
        if (ip != null && repository.countByIpAndCreeLeAfter(ip, il24h) >= MAX_PAR_IP_PAR_JOUR) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "LIMITE_SMS",
                    "Trop de demandes de code depuis cette connexion. Réessayez plus tard.");
        }

        repository.invalider(telephone, objet);

        String code = String.format("%06d", RANDOM.nextInt(1_000_000));
        OtpCode otp = new OtpCode();
        otp.setTelephone(telephone);
        otp.setObjet(objet);
        otp.setCodeHash(hacher(telephone, code));
        otp.setExpireLe(maintenant.plus(VALIDITE));
        otp.setIp(ip);
        otp.setCreeLe(maintenant);
        repository.save(otp);

        sms.envoyer(telephone, "Transigo : votre code de vérification est " + code
                + ". Il expire dans 5 minutes. Ne le communiquez à personne.");
        return DELAI_RENVOI.toSeconds();
    }

    /** Vérifie le code ; chaque erreur est comptée (pas d'annulation de transaction sur ApiException). */
    @Transactional(noRollbackFor = ApiException.class)
    public void verifier(String telephone, ObjetOtp objet, String code) {
        OtpCode otp = repository.findFirstByTelephoneAndObjetAndUtiliseFalseOrderByCreeLeDesc(telephone, objet)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "CODE_INVALIDE",
                        "Code invalide ou expiré. Demandez un nouveau code."));

        if (otp.getExpireLe().isBefore(clock.instant())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CODE_EXPIRE", "Ce code a expiré. Demandez un nouveau code.");
        }
        if (otp.getTentatives() >= MAX_TENTATIVES) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TROP_D_ESSAIS",
                    "Trop d'essais. Demandez un nouveau code.");
        }

        String saisi = code == null ? "" : code.trim();
        boolean correct = MessageDigest.isEqual(
                hacher(telephone, saisi).getBytes(StandardCharsets.UTF_8),
                otp.getCodeHash().getBytes(StandardCharsets.UTF_8));
        if (!correct) {
            otp.setTentatives(otp.getTentatives() + 1);
            int restants = MAX_TENTATIVES - otp.getTentatives();
            throw new ApiException(HttpStatus.BAD_REQUEST, "CODE_INCORRECT", restants > 0
                    ? "Code incorrect. Il vous reste " + restants + " essai(s)."
                    : "Code incorrect. Demandez un nouveau code.");
        }
        otp.setUtilise(true);
    }

    /** Nettoyage quotidien des codes de plus de 2 jours. */
    @Scheduled(cron = "0 30 3 * * *")
    @Transactional
    public void nettoyer() {
        int supprimes = repository.supprimerAvant(clock.instant().minus(Duration.ofDays(2)));
        if (supprimes > 0) {
            log.info("{} codes SMS supprimés", supprimes);
        }
    }

    static String hacher(String telephone, String code) {
        try {
            MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(sha256.digest((telephone + ":" + code).getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponible", e);
        }
    }
}
