package tn.transigo.commun.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import tn.transigo.utilisateur.Role;
import tn.transigo.utilisateur.StatutCompte;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;

/** Crée le premier compte administrateur au démarrage s'il n'en existe aucun. */
@Component
public class AdminInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInitializer.class);

    private final UtilisateurRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String motDePasse;

    public AdminInitializer(UtilisateurRepository repository, PasswordEncoder passwordEncoder,
                            @Value("${app.admin.email}") String email,
                            @Value("${app.admin.password}") String motDePasse) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.email = email;
        this.motDePasse = motDePasse;
    }

    @Override
    public void run(String... args) {
        if (repository.existsByRole(Role.ADMIN)) {
            return;
        }
        Utilisateur admin = new Utilisateur();
        admin.setPrenom("Admin");
        admin.setNom("Transigo");
        admin.setEmail(email.toLowerCase());
        admin.setMotDePasse(passwordEncoder.encode(motDePasse));
        admin.setRole(Role.ADMIN);
        admin.setStatut(StatutCompte.ACTIF);
        repository.save(admin);
        log.info("Compte administrateur créé : {} (changez le mot de passe en production)", email);
    }
}
