package tn.transigo.flotte;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.time.Year;

/** Année d'un véhicule : de 1970 à l'année en cours + 1 (les modèles de l'année suivante se vendent déjà). */
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = AnneeVehicule.Validateur.class)
public @interface AnneeVehicule {

    int MIN = 1970;

    String message() default "{transigo.vehicule.annee}";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validateur implements ConstraintValidator<AnneeVehicule, Integer> {

        @Override
        public boolean isValid(Integer annee, ConstraintValidatorContext contexte) {
            return estValide(annee, Year.now().getValue());
        }

        /** L'année est facultative. */
        static boolean estValide(Integer annee, int anneeEnCours) {
            return annee == null || (annee >= MIN && annee <= anneeEnCours + 1);
        }
    }
}
