package tn.transigo.auth.dto;

import jakarta.validation.constraints.*;
import tn.transigo.utilisateur.Role;

public record InscriptionRequest(
        @NotBlank(message = "Le nom est obligatoire")
        @Size(max = 100, message = "Le nom ne doit pas dépasser 100 caractères")
        String nom,

        @NotBlank(message = "L'email est obligatoire")
        @Email(message = "Email invalide")
        String email,

        @Pattern(regexp = "^$|^\\+?[0-9 ]{8,20}$", message = "Numéro de téléphone invalide")
        String telephone,

        @Size(max = 150, message = "Le nom de l'entreprise ne doit pas dépasser 150 caractères")
        String entreprise,

        @NotBlank(message = "Le mot de passe est obligatoire")
        @Size(min = 8, max = 100, message = "Le mot de passe doit contenir au moins 8 caractères")
        String motDePasse,

        @NotNull(message = "Le type de compte est obligatoire")
        Role role
) {
}
