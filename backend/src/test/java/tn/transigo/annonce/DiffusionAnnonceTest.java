package tn.transigo.annonce;

import org.junit.jupiter.api.Test;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.flotte.VehiculeRepository;
import tn.transigo.referentiel.Activite;
import tn.transigo.transporteur.ProfilTransporteurRepository;

import java.math.BigDecimal;
import java.time.Clock;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class DiffusionAnnonceTest {

    private static final Lieu SFAX = lieu("TN", "34.739436", "10.760402");
    private static final Lieu SOUSSE = lieu("TN", "35.828829", "10.640525");
    private static final Lieu PARIS = lieu("FR", "48.856600", "2.352200");

    private static Lieu lieu(String pays, String lat, String lng) {
        return new Lieu("Adresse", pays, new BigDecimal(lat), new BigDecimal(lng));
    }

    private static Annonce annonce(Activite activite, Lieu depart, Lieu arrivee) {
        Annonce a = new Annonce();
        a.setActivite(activite);
        a.setDepart(depart);
        a.setArrivee(arrivee);
        return a;
    }

    /** Régression : la publication échouait (erreur 500) dès que départ et arrivée étaient dans le même pays. */
    @Test
    void unTrajetDansUnSeulPaysTrouveSesTransporteurs() {
        ProfilTransporteurRepository profils = mock(ProfilTransporteurRepository.class);
        Compatibilite compatibilite = new Compatibilite(profils, mock(VehiculeRepository.class), Clock.systemUTC());
        for (Activite activite : Activite.values()) {
            assertEquals(List.of(), compatibilite.transporteursCompatibles(annonce(activite, SFAX, SOUSSE)));
            verify(profils).candidats(activite, Set.of("TN"));
        }
        // Dépannage sur place : l'arrivée est le lieu de la panne
        assertEquals(Set.of("TN"), Compatibilite.paysConcernes(annonce(Activite.REMORQUAGE, SFAX, SFAX)));
    }

    @Test
    void unTrajetInternationalConcerneLesDeuxPays() {
        assertEquals(Set.of("TN", "FR"), Compatibilite.paysConcernes(annonce(Activite.MARCHANDISE, SFAX, PARIS)));
    }

    @Test
    void unEchecDeDiffusionNeRemontePasAuClient() {
        DiffusionAnnonce diffusion = mock(DiffusionAnnonce.class);
        when(diffusion.diffuser(7L)).thenThrow(new IllegalStateException("base indisponible"));
        assertDoesNotThrow(() -> new DiffusionAnnonceListener(diffusion).surPublication(new AnnoncePubliee(7L)));
        verify(diffusion).diffuser(7L);
    }

    @Test
    void leDepartEtLArriveeDoiventEtreDifferents() {
        assertDoesNotThrow(() -> ReglesAnnonce.verifierLieux(SFAX, SOUSSE));
        var e = assertThrows(ApiException.class, () -> ReglesAnnonce.verifierLieux(SFAX, lieu("TN", "34.739436", "10.760402")));
        assertEquals("LIEUX_IDENTIQUES", e.getCode());
    }
}
