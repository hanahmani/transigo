package tn.transigo.flotte;

import org.springframework.http.HttpStatus;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.flotte.document.DocumentVehicule;
import tn.transigo.flotte.document.StatutDocument;
import tn.transigo.flotte.document.TypeDocument;
import tn.transigo.referentiel.Activite;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Collection;
import java.util.Set;
import java.util.stream.Collectors;

/** Règles métier d'un véhicule selon son activité (sans accès à la base : faciles à tester). */
public final class ReglesVehicule {

    private ReglesVehicule() {
    }

    /**
     * La capacité utile dépend de l'activité :
     * marchandise -> charge utile en tonnes ; déménagement -> volume en m³ ;
     * remorquage -> charge remorquable en tonnes ; bus -> nombre de places.
     */
    public static void verifierCapacite(Activite activite, BigDecimal tonnes, BigDecimal volume, Integer places) {
        switch (activite) {
            case MARCHANDISE -> exiger(tonnes != null, "Indiquez la charge utile du véhicule (en tonnes)");
            case DEMENAGEMENT -> exiger(volume != null, "Indiquez le volume utile du véhicule (en m³)");
            case REMORQUAGE -> exiger(tonnes != null, "Indiquez la charge remorquable (en tonnes)");
            case BUS -> exiger(places != null, "Indiquez le nombre de places passagers");
        }
    }

    /** Chaque équipement doit avoir un sens pour l'activité du véhicule (ex. pas de Wi-Fi sur une dépanneuse). */
    public static void verifierEquipements(Activite activite, Collection<Equipement> equipements) {
        Set<Equipement> inadaptes = equipements.stream().filter(e -> !e.concerne(activite)).collect(Collectors.toSet());
        if (!inadaptes.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EQUIPEMENT_INADAPTE",
                    "Équipement non adapté à ce type de véhicule : " + inadaptes);
        }
    }

    /** Les trois documents du véhicule ont été envoyés (et aucun n'est refusé). */
    public static boolean documentsComplets(Collection<DocumentVehicule> documents) {
        Set<TypeDocument> envoyes = documents.stream()
                .filter(d -> d.getStatut() != StatutDocument.REFUSE)
                .map(DocumentVehicule::getType)
                .collect(Collectors.toSet());
        return envoyes.containsAll(Arrays.asList(TypeDocument.values()));
    }

    private static void exiger(boolean condition, String message) {
        if (!condition) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CAPACITE_REQUISE", message);
        }
    }
}
