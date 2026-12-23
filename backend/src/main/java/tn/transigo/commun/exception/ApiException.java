package tn.transigo.commun.exception;

import org.springframework.http.HttpStatus;

import java.util.Map;

/**
 * Erreur métier avec un code HTTP, un message affichable et un code optionnel
 * que le frontend peut tester (ex. "TELEPHONE_NON_VERIFIE") et traduire.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;
    private final Map<String, Object> details;
    private final Map<String, String> erreurs;

    public ApiException(HttpStatus status, String message) {
        this(status, null, message);
    }

    public ApiException(HttpStatus status, String code, String message) {
        this(status, code, message, null, null);
    }

    /** {@code details} : valeurs dont l'interface a besoin pour expliquer l'erreur (ex. le solde à confirmer). */
    public ApiException(HttpStatus status, String code, String message, Map<String, Object> details) {
        this(status, code, message, details, null);
    }

    private ApiException(HttpStatus status, String code, String message, Map<String, Object> details,
                         Map<String, String> erreurs) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
        this.erreurs = erreurs;
    }

    /** Erreur 400 rattachée à un champ du formulaire, comme une erreur de validation. */
    public static ApiException champ(String champ, String code, String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, code, message, null, Map.of(champ, message));
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }

    public Map<String, Object> getDetails() {
        return details;
    }

    public Map<String, String> getErreurs() {
        return erreurs;
    }
}
