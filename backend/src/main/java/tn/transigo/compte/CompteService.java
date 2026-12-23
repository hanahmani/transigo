package tn.transigo.compte;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.annonce.Annonce;
import tn.transigo.annonce.AnnonceRepository;
import tn.transigo.annonce.StatutAnnonce;
import tn.transigo.auth.refresh.RefreshTokenRepository;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.commun.stockage.StockageService;
import tn.transigo.flotte.VehiculeRepository;
import tn.transigo.notification.NotificationRepository;
import tn.transigo.offre.Offre;
import tn.transigo.offre.OffreRepository;
import tn.transigo.offre.OffreService;
import tn.transigo.offre.StatutOffre;
import tn.transigo.transporteur.document.DocumentTransporteur;
import tn.transigo.transporteur.document.DocumentTransporteurRepository;
import tn.transigo.utilisateur.Role;
import tn.transigo.utilisateur.StatutCompte;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;

import java.time.Instant;
import java.util.EnumSet;
import java.util.List;
import java.util.UUID;

/**
 * Suppression du compte à la demande de l'utilisateur (exigée par Google Play et par le droit des données personnelles).
 * Les données d'identité sont effacées ; l'historique des courses et des mouvements de solde est conservé
 * sous forme anonyme (obligations comptables).
 */
@Service
@Transactional
public class CompteService {

    private final UtilisateurRepository utilisateurs;
    private final PasswordEncoder encoder;
    private final AnnonceRepository annonces;
    private final OffreRepository offres;
    private final OffreService offreService;
    private final VehiculeRepository vehicules;
    private final DocumentTransporteurRepository documents;
    private final StockageService stockage;
    private final NotificationRepository notifications;
    private final RefreshTokenRepository refreshTokens;

    public CompteService(UtilisateurRepository utilisateurs, PasswordEncoder encoder, AnnonceRepository annonces,
                         OffreRepository offres, OffreService offreService, VehiculeRepository vehicules,
                         DocumentTransporteurRepository documents, StockageService stockage,
                         NotificationRepository notifications, RefreshTokenRepository refreshTokens) {
        this.utilisateurs = utilisateurs;
        this.encoder = encoder;
        this.annonces = annonces;
        this.offres = offres;
        this.offreService = offreService;
        this.vehicules = vehicules;
        this.documents = documents;
        this.stockage = stockage;
        this.notifications = notifications;
        this.refreshTokens = refreshTokens;
    }

    public void supprimer(Long utilisateurId, String motDePasse) {
        Utilisateur u = utilisateurs.findById(utilisateurId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Compte introuvable"));
        if (u.getRole() == Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Un compte administrateur ne se supprime pas depuis l'application");
        }
        if (motDePasse == null || !encoder.matches(motDePasse, u.getMotDePasse())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "MOT_DE_PASSE_INCORRECT", "Mot de passe incorrect");
        }
        long enCours = u.getRole() == Role.CLIENT ? annonces.coursesActives(u.getId()) : offres.coursesActives(u.getId());
        if (enCours > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "COURSE_EN_COURS",
                    "Vous avez une course confirmée ou en cours : terminez-la ou annulez-la avant de supprimer votre compte");
        }
        Instant maintenant = Instant.now();

        if (u.getRole() == Role.CLIENT) {
            List<Annonce> ouvertes = annonces.findByClientIdAndStatutIn(u.getId(),
                    EnumSet.of(StatutAnnonce.BROUILLON, StatutAnnonce.PUBLIEE, StatutAnnonce.OFFRES_RECUES));
            for (Annonce a : ouvertes) {
                a.setStatut(StatutAnnonce.ANNULEE);
                a.setAnnuleeLe(maintenant);
                offreService.surAnnulationAnnonce(a);
            }
        } else {
            for (Offre o : offres.findByTransporteurIdAndStatut(u.getId(), StatutOffre.ENVOYEE)) {
                o.setStatut(StatutOffre.RETIREE);
            }
            vehicules.findByTransporteurIdAndSupprimeLeIsNullOrderByCreeLeDesc(u.getId()).forEach(v -> {
                v.setSupprimeLe(maintenant);
                v.setDisponible(false);
            });
            List<DocumentTransporteur> docs = documents.findByUtilisateurIdOrderByTypeAsc(u.getId());
            List<String> fichiers = docs.stream().map(DocumentTransporteur::getCheminFichier).toList();
            documents.deleteAll(docs);
            documents.flush();
            fichiers.forEach(stockage::supprimer);
        }

        // Effacement de l'identité : le numéro et l'e-mail redeviennent libres pour une nouvelle inscription
        u.setPrenom("Compte");
        u.setNom("supprimé");
        u.setEmail(null);
        u.setTelephone(null);
        u.setTelephoneVerifie(false);
        u.setMotDePasse(encoder.encode(UUID.randomUUID().toString()));
        u.setStatut(StatutCompte.SUPPRIME);
        u.setSupprimeLe(maintenant);
        notifications.supprimerTout(u.getId());
        refreshTokens.supprimerPourUtilisateur(u.getId());
    }
}
