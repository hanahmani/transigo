package tn.transigo.commun.exception;

import org.springframework.http.HttpStatus;

/** Erreur métier avec un code HTTP et un message affichable à l'utilisateur. */
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
