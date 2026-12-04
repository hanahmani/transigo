package tn.transigo.auth.dto;

import jakarta.validation.constraints.*;
import tn.transigo.referentiel.Activite;

import java.util.Set;

/** Requêtes et réponses de l'inscription, de la connexion et du mot de passe oublié. */
public final class AuthDtos {

    private AuthDtos() {
    }

    static final String REGLE_MOT_DE_PASSE = "^(?=.*[A-Za-z])(?=.*\\d).{8,100}$";
    static final String MESSAGE_MOT_DE_PASSE = "Le mot de passe doit contenir au moins 8 caractères, dont une lettre et un chiffre";

    // ---------- Inscription ----------

    public record InscriptionClientRequest(
            @NotBlank(message = "Le prénom est obligatoire") @Size(max = 60) String prenom,
            @NotBlank(message = "Le nom est obligatoire") @Size(max = 100) String nom,
            @NotBlank(message = "Le pays est obligatoire") @Size(min = 2, max = 2) String pays,
            @NotBlank(message = "Le téléphone est obligatoire") String telephone,
            @Email(message = "Email invalide") @Size(max = 150) String email,
            @NotBlank(message = "Le mot de passe est obligatoire")
            @Pattern(regexp = REGLE_MOT_DE_PASSE, message = MESSAGE_MOT_DE_PASSE) String motDePasse
    ) {
    }

    public record InscriptionTransporteurRequest(
            // Étape 1 : activités
            @NotEmpty(message = "Choisissez au moins une activité") Set<Activite> activites,
            // Étape 2 : véhicule(s) principal(aux)
            @NotEmpty(message = "Choisissez au moins un type de véhicule") Set<Long> categories,
            // Étape 3 : informations professionnelles
            @NotBlank(message = "Le prénom est obligatoire") @Size(max = 60) String prenom,
            @NotBlank(message = "Le nom est obligatoire") @Size(max = 100) String nom,
            @NotBlank(message = "L'adresse est obligatoire") @Size(max = 255) String adresse,
            @NotBlank(message = "La ville est obligatoire") @Size(max = 80) String ville,
            @Size(max = 10) String codePostal,
            @NotBlank(message = "Le pays est obligatoire") @Size(min = 2, max = 2) String pays,
            // Zones desservies : des pays, éventuellement précisés par régions
            @NotEmpty(message = "Choisissez au moins un pays desservi") Set<String> paysDesservis,
            Set<String> regions,
            boolean societe,
            @Size(max = 150) String raisonSociale,
            @Size(max = 30) String identifiantFiscal,
            @Size(max = 20) String fax,
            @Size(max = 50) String registreCommerce,
            @Size(max = 120) String responsableAdministratif,
            // Étape 4 : identifiants
            @NotBlank(message = "Le téléphone est obligatoire") String telephone,
            @Email(message = "Email invalide") @Size(max = 150) String email,
            @NotBlank(message = "Le mot de passe est obligatoire")
            @Pattern(regexp = REGLE_MOT_DE_PASSE, message = MESSAGE_MOT_DE_PASSE) String motDePasse
    ) {
    }

    /** Réponse après l'envoi d'un code SMS. */
    public record CodeEnvoyeReponse(String telephone, long delaiRenvoi, String message) {
    }

    public record VerificationRequest(
            @NotBlank(message = "Le téléphone est obligatoire") String telephone,
            @NotBlank(message = "Le code est obligatoire")
            @Pattern(regexp = "^\\d{6}$", message = "Le code contient 6 chiffres") String code
    ) {
    }

    public record TelephoneRequest(@NotBlank(message = "Le téléphone est obligatoire") String telephone) {
    }

    // ---------- Connexion ----------

    /**
     * identifiant = numéro de téléphone ou adresse email.
     * espace = onglet choisi sur la page de connexion (CLIENT ou TRANSPORTEUR) ; null = pas de contrôle.
     */
    public record ConnexionRequest(
            @NotBlank(message = "Le téléphone ou l'email est obligatoire") String identifiant,
            @NotBlank(message = "Le mot de passe est obligatoire") String motDePasse,
            tn.transigo.utilisateur.Role espace
    ) {
    }

    // ---------- Mot de passe oublié ----------

    public record ReinitialisationRequest(
            @NotBlank(message = "Le téléphone est obligatoire") String telephone,
            @NotBlank(message = "Le code est obligatoire")
            @Pattern(regexp = "^\\d{6}$", message = "Le code contient 6 chiffres") String code,
            @NotBlank(message = "Le mot de passe est obligatoire")
            @Pattern(regexp = REGLE_MOT_DE_PASSE, message = MESSAGE_MOT_DE_PASSE) String nouveauMotDePasse
    ) {
    }
}
