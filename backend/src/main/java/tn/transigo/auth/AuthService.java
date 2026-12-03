package tn.transigo.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.auth.dto.AuthResponse;
import tn.transigo.auth.dto.ConnexionRequest;
import tn.transigo.auth.dto.InscriptionRequest;
import tn.transigo.auth.refresh.RefreshTokenService;
import tn.transigo.auth.security.JwtService;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.utilisateur.Role;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;
import tn.transigo.utilisateur.dto.UtilisateurDto;

@Service
public class AuthService {

    private final UtilisateurRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;

    public AuthService(UtilisateurRepository repository, PasswordEncoder passwordEncoder,
                       JwtService jwtService, RefreshTokenService refreshTokenService) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
    }

    /**
     * Résultat d'une authentification : la réponse JSON (avec le JWT d'accès)
     * et le refresh token, que le contrôleur place dans un cookie HttpOnly.
     */
    public record Session(AuthResponse reponse, String refreshToken) {
    }

    @Transactional
    public Session inscrire(InscriptionRequest req) {
        if (req.role() == Role.ADMIN) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Ce type de compte ne peut pas être créé à l'inscription");
        }
        String email = req.email().trim().toLowerCase();
        if (repository.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Un compte existe déjà avec cet email");
        }

        Utilisateur u = new Utilisateur();
        u.setNom(req.nom().trim());
        u.setEmail(email);
        u.setTelephone(vide(req.telephone()));
        u.setEntreprise(vide(req.entreprise()));
        u.setMotDePasse(passwordEncoder.encode(req.motDePasse()));
        u.setRole(req.role());
        // Règle métier : les clients sont actifs tout de suite,
        // les transporteurs doivent être validés par l'administrateur.
        u.setActif(req.role() == Role.CLIENT);
        repository.save(u);

        if (!u.isActif()) {
            return new Session(new AuthResponse(null, UtilisateurDto.from(u),
                    "Compte créé. Il sera activé après validation par l'administrateur Transigo."), null);
        }
        return ouvrirSession(u, "Compte créé avec succès.");
    }

    public Session connecter(ConnexionRequest req) {
        Utilisateur u = repository.findByEmail(req.email().trim().toLowerCase())
                .filter(x -> passwordEncoder.matches(req.motDePasse(), x.getMotDePasse()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Email ou mot de passe incorrect"));

        if (!u.isActif()) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Votre compte est en attente de validation par l'administrateur");
        }
        return ouvrirSession(u, null);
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

    private Session ouvrirSession(Utilisateur u, String message) {
        return new Session(new AuthResponse(jwtService.generer(u), UtilisateurDto.from(u), message),
                refreshTokenService.creer(u));
    }

    private static String vide(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
