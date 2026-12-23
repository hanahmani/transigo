package tn.transigo.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import tn.transigo.auth.dto.AuthDtos.ConnexionRequest;
import tn.transigo.auth.dto.AuthResponse;
import tn.transigo.auth.refresh.RefreshTokenService;
import tn.transigo.auth.security.JwtService;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.commun.web.Telephone;
import tn.transigo.utilisateur.Role;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;
import tn.transigo.utilisateur.dto.UtilisateurDto;

import java.util.Optional;

/** Connexion (téléphone ou email), renouvellement de session et déconnexion. */
@Service
public class AuthService {

    private final UtilisateurRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final TentativesConnexion tentatives;

    public AuthService(UtilisateurRepository repository, PasswordEncoder passwordEncoder, JwtService jwtService,
                       RefreshTokenService refreshTokenService, TentativesConnexion tentatives) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.tentatives = tentatives;
    }

    /**
     * Résultat d'une authentification : la réponse JSON (avec le JWT d'accès)
     * et le refresh token, que le contrôleur place dans un cookie HttpOnly.
     */
    public record Session(AuthResponse reponse, String refreshToken) {
    }

    public Session connecter(ConnexionRequest req) {
        String cle = req.identifiant().trim().toLowerCase();
        tentatives.verifier(cle);

        Utilisateur u = chercher(req.identifiant())
                .filter(x -> x.getSupprimeLe() == null)
                .filter(x -> passwordEncoder.matches(req.motDePasse(), x.getMotDePasse()))
                .orElseThrow(() -> {
                    tentatives.echec(cle);
                    return new ApiException(HttpStatus.UNAUTHORIZED, "IDENTIFIANTS_INCORRECTS",
                            "Téléphone, email ou mot de passe incorrect");
                });
        tentatives.succes(cle);

        // Un compte ne se connecte que depuis son propre espace (l'administrateur, depuis n'importe lequel).
        if (req.espace() != null && u.getRole() != Role.ADMIN && u.getRole() != req.espace()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "MAUVAIS_ESPACE", u.getRole() == Role.TRANSPORTEUR
                    ? "Ce compte est un compte transporteur. Connectez-vous depuis l'espace transporteur."
                    : "Ce compte est un compte client. Connectez-vous depuis l'espace client.");
        }

        return switch (u.getStatut()) {
            case EN_ATTENTE_OTP -> throw new ApiException(HttpStatus.FORBIDDEN, "TELEPHONE_NON_VERIFIE",
                    "Votre numéro n'est pas encore vérifié. Terminez votre inscription avec le code reçu par SMS.");
            case SUPPRIME -> throw new ApiException(HttpStatus.UNAUTHORIZED, "IDENTIFIANTS_INVALIDES",
                    "Identifiants incorrects");
            case SUSPENDU -> throw new ApiException(HttpStatus.FORBIDDEN, "COMPTE_SUSPENDU",
                    "Votre compte est suspendu. Contactez le support Transigo.");
            default -> ouvrirSession(u, null);
        };
    }

    /** Échange un refresh token valide contre un nouveau JWT d'accès et un nouveau refresh token. */
    public Session rafraichir(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Session expirée, veuillez vous reconnecter");
        }
        RefreshTokenService.Rotation rotation = refreshTokenService.renouveler(refreshToken);
        Utilisateur u = rotation.utilisateur();
        return new Session(new AuthResponse(jwtService.generer(u), UtilisateurDto.from(u), null),
                rotation.refreshToken());
    }

    public void deconnecter(String refreshToken) {
        if (refreshToken != null && !refreshToken.isBlank()) {
            refreshTokenService.revoquer(refreshToken);
        }
    }

    /** Ouvre une session (JWT + refresh token). Utilisé aussi à la fin de l'inscription. */
    public Session ouvrirSession(Utilisateur u, String message) {
        return new Session(new AuthResponse(jwtService.generer(u), UtilisateurDto.from(u), message),
                refreshTokenService.creer(u));
    }

    private Optional<Utilisateur> chercher(String identifiant) {
        String saisie = identifiant.trim();
        if (saisie.contains("@")) {
            return repository.findByEmail(saisie.toLowerCase());
        }
        String telephone = Telephone.normaliserOuNull(saisie);
        return telephone == null ? Optional.empty() : repository.findByTelephone(telephone);
    }
}
