package tn.transigo.commun.exception;

import org.springframework.http.HttpStatus;

/**
 * Erreur métier avec un code HTTP, un message affichable et un code optionnel
 * que le frontend peut tester (ex. "TELEPHONE_NON_VERIFIE") et traduire.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public ApiException(HttpStatus status, String message) {
        this(status, null, message);
    }

    public ApiException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
