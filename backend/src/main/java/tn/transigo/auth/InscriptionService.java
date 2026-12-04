package tn.transigo.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.auth.dto.AuthDtos.CodeEnvoyeReponse;
import tn.transigo.auth.dto.AuthDtos.InscriptionClientRequest;
import tn.transigo.auth.dto.AuthDtos.InscriptionTransporteurRequest;
import tn.transigo.auth.dto.AuthDtos.VerificationRequest;
import tn.transigo.auth.otp.ObjetOtp;
import tn.transigo.auth.otp.OtpService;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.commun.web.IdentifiantFiscal;
import tn.transigo.commun.web.Telephone;
import tn.transigo.referentiel.Activite;
import tn.transigo.referentiel.CategorieVehicule;
import tn.transigo.referentiel.CategorieVehiculeRepository;
import tn.transigo.referentiel.Pays;
import tn.transigo.referentiel.PaysRepository;
import tn.transigo.referentiel.Region;
import tn.transigo.referentiel.RegionRepository;
import tn.transigo.transporteur.ProfilTransporteur;
import tn.transigo.transporteur.ProfilTransporteurRepository;
import tn.transigo.utilisateur.Role;
import tn.transigo.utilisateur.StatutCompte;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;

import java.time.Clock;
import java.time.Duration;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Inscription en deux temps :
 * 1. le formulaire complet crée le compte au statut EN_ATTENTE_OTP et envoie un code par SMS ;
 * 2. le code vérifié active le client (ACTIF) ou place le transporteur EN_ATTENTE_VALIDATION.
 * Une inscription non terminée peut être reprise : le compte en attente est remplacé.
 */
@Service
public class InscriptionService {

    private static final Logger log = LoggerFactory.getLogger(InscriptionService.class);

    private final UtilisateurRepository utilisateurs;
    private final ProfilTransporteurRepository profils;
    private final PaysRepository pays;
    private final RegionRepository regions;
    private final CategorieVehiculeRepository categories;
    private final PasswordEncoder passwordEncoder;
    private final OtpService otpService;
    private final AuthService authService;
    private final Clock clock;

    public InscriptionService(UtilisateurRepository utilisateurs, ProfilTransporteurRepository profils,
                              PaysRepository pays, RegionRepository regions, CategorieVehiculeRepository categories,
                              PasswordEncoder passwordEncoder, OtpService otpService, AuthService authService,
                              Clock clock) {
        this.utilisateurs = utilisateurs;
        this.profils = profils;
        this.pays = pays;
        this.regions = regions;
        this.categories = categories;
        this.passwordEncoder = passwordEncoder;
        this.otpService = otpService;
        this.authService = authService;
        this.clock = clock;
    }

    @Transactional
    public CodeEnvoyeReponse inscrireClient(InscriptionClientRequest req, String ip) {
        String telephone = Telephone.normaliser(req.telephone());
        String email = email(req.email());
        Pays paysClient = paysActif(req.pays());
        liberer(telephone, email);

        Utilisateur u = nouveau(Role.CLIENT, req.prenom(), req.nom(), telephone, email, req.motDePasse());
        u.setPaysCode(paysClient.getCode());
        utilisateurs.save(u);
        return envoyerCode(telephone, ip);
    }

    @Transactional
    public CodeEnvoyeReponse inscrireTransporteur(InscriptionTransporteurRequest req, String ip) {
        String telephone = Telephone.normaliser(req.telephone());
        String email = email(req.email());

        // Véhicules : chaque catégorie doit correspondre à une activité choisie, et chaque activité doit avoir un véhicule
        List<CategorieVehicule> choisies = categories.findAllById(req.categories()).stream()
                .filter(CategorieVehicule::isActif).toList();
        if (choisies.size() != req.categories().size()
                || choisies.stream().anyMatch(c -> !req.activites().contains(c.getActivite()))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Type de véhicule invalide pour les activités choisies");
        }
        Set<Activite> couvertes = choisies.stream().map(CategorieVehicule::getActivite).collect(Collectors.toSet());
        if (!couvertes.containsAll(req.activites())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Choisissez au moins un véhicule pour chaque activité");
        }

        Pays paysAdresse = paysActif(req.pays());

        // Zones desservies : pays actifs, et régions appartenant à ces pays (aucune région = tout le pays)
        List<Pays> desservis = pays.findAllById(req.paysDesservis()).stream().filter(Pays::isActif).toList();
        if (desservis.size() != req.paysDesservis().size()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Pays desservi invalide");
        }
        Set<String> regionsDemandees = req.regions() == null ? Set.of() : req.regions();
        List<Region> regionsChoisies = regions.findAllById(regionsDemandees);
        if (regionsChoisies.size() != regionsDemandees.size()
                || regionsChoisies.stream().anyMatch(r -> !req.paysDesservis().contains(r.getPaysCode()))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Région invalide pour les pays desservis");
        }

        String identifiantFiscal = null;
        if (req.societe()) {
            if (vide(req.raisonSociale()) == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "La raison sociale est obligatoire pour une société");
            }
            identifiantFiscal = IdentifiantFiscal.normaliser(req.identifiantFiscal(), paysAdresse.getCode(), paysAdresse.isUe());
        }

        liberer(telephone, email);

        Utilisateur u = nouveau(Role.TRANSPORTEUR, req.prenom(), req.nom(), telephone, email, req.motDePasse());
        u.setPaysCode(paysAdresse.getCode());
        utilisateurs.save(u);

        ProfilTransporteur p = new ProfilTransporteur();
        p.setUtilisateur(u);
        p.setAdresse(req.adresse().trim());
        p.setVille(req.ville().trim());
        p.setCodePostal(vide(req.codePostal()));
        p.setPaysCode(paysAdresse.getCode());
        p.setSociete(req.societe());
        p.setRaisonSociale(req.societe() ? req.raisonSociale().trim() : null);
        p.setIdentifiantFiscal(identifiantFiscal);
        p.setFax(vide(req.fax()));
        p.setRegistreCommerce(vide(req.registreCommerce()));
        p.setResponsableAdministratif(vide(req.responsableAdministratif()));
        p.getActivites().addAll(req.activites());
        p.getPaysDesservis().addAll(desservis);
        p.getRegions().addAll(regionsChoisies);
        p.getCategories().addAll(choisies);
        profils.save(p);

        return envoyerCode(telephone, ip);
    }

    /** Renvoie un code pour une inscription en attente. */
    @Transactional
    public CodeEnvoyeReponse renvoyerCode(String saisie, String ip) {
        String telephone = Telephone.normaliser(saisie);
        enAttente(telephone);
        return envoyerCode(telephone, ip);
    }

    /** Vérifie le code SMS et ouvre la session. Les essais ratés restent comptés (pas d'annulation). */
    @Transactional(noRollbackFor = ApiException.class)
    public AuthService.Session verifier(VerificationRequest req) {
        String telephone = Telephone.normaliser(req.telephone());
        Utilisateur u = enAttente(telephone);
        otpService.verifier(telephone, ObjetOtp.INSCRIPTION, req.code());

        u.setTelephoneVerifie(true);
        if (u.getRole() == Role.CLIENT) {
            u.setStatut(StatutCompte.ACTIF);
            return authService.ouvrirSession(u, "Bienvenue sur Transigo !");
        }
        u.setStatut(StatutCompte.EN_ATTENTE_VALIDATION);
        return authService.ouvrirSession(u,
                "Inscription réussie. Envoyez vos documents : votre compte sera activé après vérification.");
    }

    /** Supprime toutes les heures les inscriptions jamais terminées depuis plus de 24 h. */
    @Scheduled(cron = "0 0 * * * *")
    @Transactional
    public void purgerInscriptionsAbandonnees() {
        List<Utilisateur> abandonnees = utilisateurs.findByStatutAndCreeLeBefore(
                StatutCompte.EN_ATTENTE_OTP, clock.instant().minus(Duration.ofHours(24)));
        if (!abandonnees.isEmpty()) {
            utilisateurs.deleteAll(abandonnees);
            log.info("{} inscriptions abandonnées supprimées", abandonnees.size());
        }
    }

    // ---------- Méthodes internes ----------

    private CodeEnvoyeReponse envoyerCode(String telephone, String ip) {
        long delai = otpService.envoyer(telephone, ObjetOtp.INSCRIPTION, ip);
        return new CodeEnvoyeReponse(Telephone.masquer(telephone), delai,
                "Un code de vérification a été envoyé par SMS.");
    }

    private Pays paysActif(String code) {
        return pays.findByCodeAndActifTrue(code == null ? "" : code.toUpperCase())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "PAYS_INVALIDE", "Pays non pris en charge"));
    }

    private Utilisateur enAttente(String telephone) {
        return utilisateurs.findByTelephone(telephone)
                .filter(u -> u.getStatut() == StatutCompte.EN_ATTENTE_OTP)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "AUCUNE_INSCRIPTION",
                        "Aucune inscription en attente pour ce numéro."));
    }

    /**
     * Le téléphone et l'email doivent être libres. Un compte encore EN_ATTENTE_OTP
     * (inscription non terminée) est supprimé pour laisser place à la nouvelle tentative.
     */
    private void liberer(String telephone, String email) {
        utilisateurs.findByTelephone(telephone).ifPresent(existant -> {
            if (existant.getStatut() != StatutCompte.EN_ATTENTE_OTP) {
                throw new ApiException(HttpStatus.CONFLICT, "TELEPHONE_UTILISE",
                        "Ce numéro est déjà associé à un compte. Connectez-vous ou utilisez « Mot de passe oublié ».");
            }
            utilisateurs.delete(existant);
            utilisateurs.flush();
        });
        if (email != null) {
            utilisateurs.findByEmail(email).ifPresent(existant -> {
                if (existant.getStatut() != StatutCompte.EN_ATTENTE_OTP) {
                    throw new ApiException(HttpStatus.CONFLICT, "EMAIL_UTILISE", "Cette adresse email est déjà utilisée.");
                }
                utilisateurs.delete(existant);
                utilisateurs.flush();
            });
        }
    }

    private Utilisateur nouveau(Role role, String prenom, String nom, String telephone, String email, String motDePasse) {
        Utilisateur u = new Utilisateur();
        u.setRole(role);
        u.setPrenom(prenom.trim());
        u.setNom(nom.trim());
        u.setTelephone(telephone);
        u.setEmail(email);
        u.setMotDePasse(passwordEncoder.encode(motDePasse));
        u.setStatut(StatutCompte.EN_ATTENTE_OTP);
        u.setCreeLe(clock.instant());
        return u;
    }

    private static String email(String saisie) {
        String e = vide(saisie);
        return e == null ? null : e.toLowerCase();
    }

    private static String vide(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
