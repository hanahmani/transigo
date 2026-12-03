package tn.transigo.commun.web;

import org.springframework.security.core.userdetails.UserDetails;

/** Raccourcis pour l'utilisateur connecté (le "username" Spring Security est l'id de l'utilisateur). */
public final class Courant {

    private Courant() {
    }

    public static Long id(UserDetails user) {
        return Long.valueOf(user.getUsername());
    }

    public static boolean estAdmin(UserDetails user) {
        return user.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
