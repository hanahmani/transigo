package tn.transigo.utilisateur.dto;

import tn.transigo.utilisateur.Role;
import tn.transigo.utilisateur.StatutCompte;
import tn.transigo.utilisateur.Utilisateur;

import java.time.Instant;

/** Ce qui est renvoyé au frontend : jamais le mot de passe. */
public record UtilisateurDto(
        Long id,
        String prenom,
        String nom,
        String email,
        String telephone,
        String pays,
        boolean telephoneVerifie,
        Role role,
        StatutCompte statut,
        String langue,
        Instant creeLe
) {
    public static UtilisateurDto from(Utilisateur u) {
        return new UtilisateurDto(u.getId(), u.getPrenom(), u.getNom(), u.getEmail(), u.getTelephone(),
                u.getPaysCode(), u.isTelephoneVerifie(), u.getRole(), u.getStatut(), u.getLangue(), u.getCreeLe());
    }
}
