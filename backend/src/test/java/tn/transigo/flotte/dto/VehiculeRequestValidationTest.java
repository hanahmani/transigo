package tn.transigo.flotte.dto;

import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.Test;
import tn.transigo.flotte.dto.FlotteDtos.VehiculeRequest;

import java.math.BigDecimal;
import java.time.Year;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Règles appliquées par l'API à l'ajout comme à la modification d'un véhicule (même objet validé par @Valid). */
class VehiculeRequestValidationTest {

    private static List<String> champsRefuses(Integer annee) {
        VehiculeRequest req = new VehiculeRequest(1L, "TN", "214 TU 8812", "Iveco", "Daily", annee,
                new BigDecimal("3.5"), null, null, Set.of());
        try (ValidatorFactory fabrique = Validation.buildDefaultValidatorFactory()) {
            return fabrique.getValidator().validate(req).stream().map(v -> v.getPropertyPath().toString()).toList();
        }
    }

    @Test
    void lAnneeNeDepassePasLAnneeProchaine() {
        int anneeEnCours = Year.now().getValue();
        assertEquals(List.of(), champsRefuses(anneeEnCours + 1));
        assertEquals(List.of("annee"), champsRefuses(anneeEnCours + 2));
        assertEquals(List.of("annee"), champsRefuses(2090));
        assertEquals(List.of("annee"), champsRefuses(1969));
    }
}
