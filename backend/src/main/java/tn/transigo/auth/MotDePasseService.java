package tn.transigo.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.auth.dto.AuthDtos.CodeEnvoyeReponse;
import tn.transigo.auth.dto.AuthDtos.ReinitialisationRequest;
import tn.transigo.auth.otp.ObjetOtp;
import tn.transigo.auth.otp.OtpService;
import tn.transigo.auth.refresh.RefreshTokenService;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.commun.web.Telephone;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;

import java.util.Optional;

/** Mot de passe oublié : code SMS puis nouveau mot de passe. */
@Service
public class MotDePasseService {

    private final UtilisateurRepository utilisateurs;
    private final OtpService otpService;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;

    public MotDePasseService(UtilisateurRepository utilisateurs, OtpService otpService,
                             PasswordEncoder passwordEncoder, RefreshTokenService refreshTokenService) {
        this.utilisateurs = utilisateurs;
        this.otpService = otpService;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenService = refreshTokenService;
    }

    /**
     * Envoie un code si le numéro correspond à un compte vérifié.
     * La réponse est la même dans tous les cas, pour ne pas révéler quels numéros sont inscrits.
     */
    @Transactional
    public CodeEnvoyeReponse demander(String saisie, String ip) {
        String telephone = Telephone.normaliser(saisie);
        long delai = OtpService.DELAI_RENVOI.toSeconds();
        if (compte(telephone).isPresent()) {
            delai = otpService.envoyer(telephone, ObjetOtp.MOT_DE_PASSE, ip);
        }
        return new CodeEnvoyeReponse(Telephone.masquer(telephone), delai,
                "Si ce numéro correspond à un compte, un code vient d'être envoyé par SMS.");
    }

    @Transactional(noRollbackFor = ApiException.class)
    public void reinitialiser(ReinitialisationRequest req) {
        String telephone = Telephone.normaliser(req.telephone());
        Utilisateur u = compte(telephone)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "CODE_INVALIDE",
                        "Code invalide ou expiré. Demandez un nouveau code."));
        otpService.verifier(telephone, ObjetOtp.MOT_DE_PASSE, req.code());
        u.setMotDePasse(passwordEncoder.encode(req.nouveauMotDePasse()));
        refreshTokenService.revoquerTous(u.getId());   // déconnecte toutes les sessions ouvertes
    }

    private Optional<Utilisateur> compte(String telephone) {
        return utilisateurs.findByTelephone(telephone)
                .filter(Utilisateur::isTelephoneVerifie)
                .filter(Utilisateur::peutSeConnecter);
    }
}
