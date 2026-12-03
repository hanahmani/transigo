package tn.transigo.auth.dto;

import tn.transigo.utilisateur.dto.UtilisateurDto;

/**
 * token est null quand le compte n'est pas encore actif
 * (transporteur en attente de validation par l'administrateur).
 */
public record AuthResponse(String token, UtilisateurDto utilisateur, String message) {
}
