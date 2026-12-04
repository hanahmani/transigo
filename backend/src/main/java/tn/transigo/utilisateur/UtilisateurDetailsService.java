package tn.transigo.utilisateur;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

/**
 * Charge un utilisateur pour Spring Security à partir de son identifiant (sujet du JWT).
 * Autorités : ROLE_CLIENT / ROLE_TRANSPORTEUR / ROLE_ADMIN, plus COMPTE_ACTIF si le compte est validé.
 * Les futures routes métier (offres, courses...) exigeront COMPTE_ACTIF.
 */
@Service
public class UtilisateurDetailsService implements UserDetailsService {

    public static final String COMPTE_ACTIF = "COMPTE_ACTIF";

    private final UtilisateurRepository repository;

    public UtilisateurDetailsService(UtilisateurRepository repository) {
        this.repository = repository;
    }

    @Override
    public UserDetails loadUserByUsername(String identifiant) {
        long id;
        try {
            id = Long.parseLong(identifiant);
        } catch (NumberFormatException e) {
            throw new UsernameNotFoundException("Identifiant invalide");
        }
        Utilisateur u = repository.findById(id)
                .filter(x -> x.getSupprimeLe() == null)
                .orElseThrow(() -> new UsernameNotFoundException("Utilisateur introuvable"));

        List<GrantedAuthority> autorites = new ArrayList<>();
        autorites.add(new SimpleGrantedAuthority("ROLE_" + u.getRole().name()));
        if (u.getStatut() == StatutCompte.ACTIF) {
            autorites.add(new SimpleGrantedAuthority(COMPTE_ACTIF));
        }
        return User.withUsername(String.valueOf(u.getId()))
                .password(u.getMotDePasse())
                .authorities(autorites)
                .disabled(!u.peutSeConnecter())
                .build();
    }
}
