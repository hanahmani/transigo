package tn.transigo.utilisateur.dto;

import tn.transigo.utilisateur.Role;
import tn.transigo.utilisateur.Utilisateur;

import java.time.Instant;

/** Ce qui est renvoyé au frontend : jamais le mot de passe. */
public record UtilisateurDto(
        Long id,
        String nom,
        String email,
        String telephone,
        String entreprise,
        Role role,
        boolean actif,
        Instant creeLe
) {
    public static UtilisateurDto from(Utilisateur u) {
        return new UtilisateurDto(u.getId(), u.getNom(), u.getEmail(), u.getTelephone(),
                u.getEntreprise(), u.getRole(), u.isActif(), u.getCreeLe());
    }
}
