package tn.transigo.flotte;

import org.junit.jupiter.api.Test;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.flotte.document.DocumentVehicule;
import tn.transigo.flotte.document.StatutDocument;
import tn.transigo.flotte.document.TypeDocument;
import tn.transigo.referentiel.Activite;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class ReglesVehiculeTest {

    private static final BigDecimal DIX = BigDecimal.TEN;

    @Test
    void laCapaciteDemandeeDependDeLActivite() {
        assertDoesNotThrow(() -> ReglesVehicule.verifierCapacite(Activite.MARCHANDISE, DIX, null, null));
        assertDoesNotThrow(() -> ReglesVehicule.verifierCapacite(Activite.DEMENAGEMENT, null, DIX, null));
        assertDoesNotThrow(() -> ReglesVehicule.verifierCapacite(Activite.REMORQUAGE, DIX, null, null));
        assertDoesNotThrow(() -> ReglesVehicule.verifierCapacite(Activite.BUS, null, null, 50));

        var e = assertThrows(ApiException.class,
                () -> ReglesVehicule.verifierCapacite(Activite.MARCHANDISE, null, DIX, null));
        assertEquals("CAPACITE_REQUISE", e.getCode());
        assertThrows(ApiException.class, () -> ReglesVehicule.verifierCapacite(Activite.DEMENAGEMENT, DIX, null, null));
        assertThrows(ApiException.class, () -> ReglesVehicule.verifierCapacite(Activite.BUS, DIX, DIX, null));
    }

    @Test
    void lesEquipementsDoiventCorrespondreALActivite() {
        assertDoesNotThrow(() -> ReglesVehicule.verifierEquipements(Activite.BUS,
                Set.of(Equipement.CLIMATISATION, Equipement.WIFI)));
        assertDoesNotThrow(() -> ReglesVehicule.verifierEquipements(Activite.DEMENAGEMENT,
                Set.of(Equipement.HAYON_ELEVATEUR, Equipement.MONTE_MEUBLE)));
        assertDoesNotThrow(() -> ReglesVehicule.verifierEquipements(Activite.MARCHANDISE, Set.of()));

        var e = assertThrows(ApiException.class, () -> ReglesVehicule.verifierEquipements(Activite.REMORQUAGE,
                Set.of(Equipement.TREUIL, Equipement.WIFI)));
        assertEquals("EQUIPEMENT_INADAPTE", e.getCode());
    }

    @Test
    void chaqueEquipementConcerneAuMoinsUneActivite() {
        for (Equipement eq : Equipement.values()) {
            assertFalse(eq.getActivites().isEmpty(), eq.name());
        }
    }

    @Test
    void lesDocumentsSontCompletsQuandLesTroisSontEnvoyesSansRefus() {
        var certificat = doc(TypeDocument.CERTIFICAT_IMMATRICULATION, StatutDocument.EN_ATTENTE);
        var assurance = doc(TypeDocument.ASSURANCE, StatutDocument.VALIDE);
        var controle = doc(TypeDocument.CONTROLE_TECHNIQUE, StatutDocument.EN_ATTENTE);

        assertTrue(ReglesVehicule.documentsComplets(List.of(certificat, assurance, controle)));
        assertFalse(ReglesVehicule.documentsComplets(List.of(certificat, assurance)));
        assertFalse(ReglesVehicule.documentsComplets(List.of(certificat, assurance,
                doc(TypeDocument.CONTROLE_TECHNIQUE, StatutDocument.REFUSE))));
    }

    private static DocumentVehicule doc(TypeDocument type, StatutDocument statut) {
        DocumentVehicule d = new DocumentVehicule();
        d.setType(type);
        d.setStatut(statut);
        return d;
    }
}
