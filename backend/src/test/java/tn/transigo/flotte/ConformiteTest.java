package tn.transigo.flotte;

import org.junit.jupiter.api.Test;
import tn.transigo.flotte.Conformite.EtatDocument;
import tn.transigo.flotte.Conformite.EtatVehicule;
import tn.transigo.flotte.document.DocumentVehicule;
import tn.transigo.flotte.document.StatutDocument;
import tn.transigo.flotte.document.TypeDocument;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ConformiteTest {

    private static final LocalDate AUJOURDHUI = LocalDate.of(2026, 12, 1);

    private static DocumentVehicule doc(TypeDocument type, StatutDocument statut, LocalDate expiration) {
        DocumentVehicule d = new DocumentVehicule();
        d.setType(type);
        d.setStatut(statut);
        d.setDateExpiration(expiration);
        return d;
    }

    private static List<DocumentVehicule> dossierValide() {
        return List.of(
                doc(TypeDocument.CERTIFICAT_IMMATRICULATION, StatutDocument.VALIDE, null),
                doc(TypeDocument.ASSURANCE, StatutDocument.VALIDE, AUJOURDHUI.plusMonths(6)),
                doc(TypeDocument.CONTROLE_TECHNIQUE, StatutDocument.VALIDE, AUJOURDHUI.plusMonths(6)));
    }

    @Test
    void documentAbsentEstManquant() {
        assertEquals(EtatDocument.MANQUANT, Conformite.etatDocument(null, AUJOURDHUI));
    }

    @Test
    void documentExpireMemeSiValide() {
        var d = doc(TypeDocument.ASSURANCE, StatutDocument.VALIDE, AUJOURDHUI.minusDays(1));
        assertEquals(EtatDocument.EXPIRE, Conformite.etatDocument(d, AUJOURDHUI));
    }

    @Test
    void documentQuiExpireDansMoinsDe30JoursDeclencheUneAlerte() {
        var d = doc(TypeDocument.ASSURANCE, StatutDocument.VALIDE, AUJOURDHUI.plusDays(30));
        assertEquals(EtatDocument.EXPIRE_BIENTOT, Conformite.etatDocument(d, AUJOURDHUI));
    }

    @Test
    void documentQuiExpireAujourdhuiEstEncoreValable() {
        var d = doc(TypeDocument.ASSURANCE, StatutDocument.VALIDE, AUJOURDHUI);
        assertEquals(EtatDocument.EXPIRE_BIENTOT, Conformite.etatDocument(d, AUJOURDHUI));
    }

    @Test
    void dossierCompletEtValideRendLeVehiculeConforme() {
        assertEquals(EtatVehicule.CONFORME, Conformite.etatVehicule(dossierValide(), AUJOURDHUI));
    }

    @Test
    void dossierSansControleTechniqueEstACompleter() {
        var docs = dossierValide().subList(0, 2);
        assertEquals(EtatVehicule.A_COMPLETER, Conformite.etatVehicule(docs, AUJOURDHUI));
    }

    @Test
    void troisDocumentsEnvoyesEnAttenteSontEnVerification() {
        var attente = List.of(
                doc(TypeDocument.CERTIFICAT_IMMATRICULATION, StatutDocument.EN_ATTENTE, null),
                doc(TypeDocument.ASSURANCE, StatutDocument.VALIDE, AUJOURDHUI.plusDays(10)),
                doc(TypeDocument.CONTROLE_TECHNIQUE, StatutDocument.EN_ATTENTE, AUJOURDHUI.plusMonths(6)));
        assertEquals(EtatVehicule.EN_VERIFICATION, Conformite.etatVehicule(attente, AUJOURDHUI));

        // Un document manquant ou expiré reste à traiter, même si les autres sont en attente
        assertEquals(EtatVehicule.A_COMPLETER, Conformite.etatVehicule(attente.subList(0, 2), AUJOURDHUI));
        var expire = List.of(attente.get(0), attente.get(2),
                doc(TypeDocument.ASSURANCE, StatutDocument.EN_ATTENTE, AUJOURDHUI.minusDays(1)));
        assertEquals(EtatVehicule.NON_CONFORME, Conformite.etatVehicule(expire, AUJOURDHUI));

        // Tant que l'équipe n'a pas validé, le véhicule ne peut pas être proposé
        Vehicule v = new Vehicule();
        v.getDocuments().addAll(attente);
        assertFalse(Conformite.estUtilisable(v, AUJOURDHUI));
    }

    @Test
    void documentRefuseRendLeVehiculeNonConforme() {
        var docs = List.of(
                doc(TypeDocument.CERTIFICAT_IMMATRICULATION, StatutDocument.REFUSE, null),
                doc(TypeDocument.ASSURANCE, StatutDocument.VALIDE, AUJOURDHUI.plusMonths(6)),
                doc(TypeDocument.CONTROLE_TECHNIQUE, StatutDocument.EN_ATTENTE, AUJOURDHUI.plusMonths(6)));
        assertEquals(EtatVehicule.NON_CONFORME, Conformite.etatVehicule(docs, AUJOURDHUI));
    }

    @Test
    void vehiculeIndisponibleNestPasUtilisable() {
        Vehicule v = new Vehicule();
        v.getDocuments().addAll(dossierValide());
        assertTrue(Conformite.estUtilisable(v, AUJOURDHUI));

        v.setDisponible(false);
        assertFalse(Conformite.estUtilisable(v, AUJOURDHUI));
    }

    @Test
    void vehiculeSupprimeNestPasUtilisable() {
        Vehicule v = new Vehicule();
        v.getDocuments().addAll(dossierValide());
        v.setSupprimeLe(java.time.Instant.now());
        assertFalse(Conformite.estUtilisable(v, AUJOURDHUI));
    }
}
