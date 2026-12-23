package tn.transigo.annonce;

import org.junit.jupiter.api.Test;
import tn.transigo.annonce.Listes.*;
import tn.transigo.annonce.dto.AnnonceDtos.AnnonceRequest;
import tn.transigo.annonce.dto.AnnonceDtos.LieuRequest;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.referentiel.Activite;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class ReglesAnnonceTest {

    private static final LocalDate AUJOURDHUI = LocalDate.of(2026, 12, 8);
    private static final LieuRequest TUNIS = new LieuRequest("Tunis", "TN", 36.8065, 10.1815);
    private static final LieuRequest SFAX = new LieuRequest("Sfax", "TN", 34.7406, 10.7603);

    private static final DetailsAnnonce.Marchandise FRET = new DetailsAnnonce.Marchandise(
            NatureMarchandise.COLIS_PALETTES, Conditionnement.PALETTES, 2_000, null, 4, Set.of(OptionMarchandise.HAYON));
    private static final DetailsAnnonce.Bus BUS_SIMPLE = new DetailsAnnonce.Bus(45, 1, TypeVoyage.EXCURSION, false, Set.of());
    private static final DetailsAnnonce.Bus BUS_ALLER_RETOUR = new DetailsAnnonce.Bus(45, 1, TypeVoyage.EXCURSION, true, Set.of());

    private static AnnonceRequest fret(LocalDate date) {
        return new AnnonceRequest(Activite.MARCHANDISE, date, null, null, null, TUNIS, SFAX, null, null, null, null,
                FRET, null, null, null);
    }

    private static AnnonceRequest bus(DetailsAnnonce.Bus details, LocalTime heure, LocalDate dateRetour, LocalTime heureRetour) {
        return new AnnonceRequest(Activite.BUS, AUJOURDHUI.plusDays(3), heure, dateRetour, heureRetour, TUNIS, SFAX,
                null, null, null, null, null, null, null, details);
    }

    private static AnnonceRequest remorquage(ServiceRemorquage service) {
        return new AnnonceRequest(Activite.REMORQUAGE, AUJOURDHUI, null, null, null, TUNIS, null, null, null, null, null,
                null, null, new DetailsAnnonce.Remorquage(service, VehiculeRemorque.VOITURE, Set.of(), 1), null);
    }

    @Test
    void neGardeQueLesDetailsDeLActivite() {
        AnnonceRequest req = new AnnonceRequest(Activite.MARCHANDISE, AUJOURDHUI, null, null, null, TUNIS, SFAX, null,
                null, null, null, FRET, null, null, BUS_SIMPLE);
        DetailsAnnonce d = ReglesAnnonce.details(req);
        assertEquals(FRET, d.marchandise());
        assertNull(d.bus());
    }

    @Test
    void exigeLesDetailsDuService() {
        AnnonceRequest req = new AnnonceRequest(Activite.DEMENAGEMENT, AUJOURDHUI, null, null, null, TUNIS, SFAX, null,
                null, null, null, FRET, null, null, null);
        var e = assertThrows(ApiException.class, () -> ReglesAnnonce.details(req));
        assertEquals("DETAILS_REQUIS", e.getCode());
    }

    @Test
    void laDateDoitEtreDansLesQuatreVingtDixJours() {
        assertDoesNotThrow(() -> ReglesAnnonce.verifierDates(fret(AUJOURDHUI), AUJOURDHUI));
        assertDoesNotThrow(() -> ReglesAnnonce.verifierDates(fret(AUJOURDHUI.plusDays(90)), AUJOURDHUI));
        assertEquals("DATE_PASSEE", assertThrows(ApiException.class,
                () -> ReglesAnnonce.verifierDates(fret(AUJOURDHUI.minusDays(1)), AUJOURDHUI)).getCode());
        assertEquals("DATE_TROP_LOINTAINE", assertThrows(ApiException.class,
                () -> ReglesAnnonce.verifierDates(fret(AUJOURDHUI.plusDays(91)), AUJOURDHUI)).getCode());
    }

    @Test
    void unBusDemandeUneHeureEtUnRetourCoherent() {
        assertEquals("HEURE_REQUISE", assertThrows(ApiException.class,
                () -> ReglesAnnonce.verifierDates(bus(BUS_SIMPLE, null, null, null), AUJOURDHUI)).getCode());
        assertDoesNotThrow(() -> ReglesAnnonce.verifierDates(bus(BUS_SIMPLE, LocalTime.of(8, 0), null, null), AUJOURDHUI));

        LocalDate jour = AUJOURDHUI.plusDays(3);
        assertEquals("RETOUR_REQUIS", assertThrows(ApiException.class, () -> ReglesAnnonce.verifierDates(
                bus(BUS_ALLER_RETOUR, LocalTime.of(8, 0), null, null), AUJOURDHUI)).getCode());
        assertEquals("RETOUR_INVALIDE", assertThrows(ApiException.class, () -> ReglesAnnonce.verifierDates(
                bus(BUS_ALLER_RETOUR, LocalTime.of(8, 0), jour, LocalTime.of(7, 0)), AUJOURDHUI)).getCode());
        assertDoesNotThrow(() -> ReglesAnnonce.verifierDates(
                bus(BUS_ALLER_RETOUR, LocalTime.of(8, 0), jour, LocalTime.of(19, 0)), AUJOURDHUI));
    }

    @Test
    void unDepannageSurPlaceNaPasDeLieuDArrivee() {
        assertFalse(ReglesAnnonce.arriveeRequise(remorquage(ServiceRemorquage.DEPANNAGE_SUR_PLACE)));
        assertTrue(ReglesAnnonce.arriveeRequise(remorquage(ServiceRemorquage.REMORQUAGE)));
        assertTrue(ReglesAnnonce.arriveeRequise(fret(AUJOURDHUI)));
    }

    @Test
    void calculeLaDistanceAVolDOiseau() {
        double km = ReglesAnnonce.volOiseauKm(36.8065, 10.1815, 34.7406, 10.7603);   // Tunis – Sfax
        assertTrue(km > 225 && km < 240, "Tunis – Sfax ≈ 235 km, obtenu " + km);
        assertEquals(0.0, ReglesAnnonce.volOiseauKm(36.8, 10.1, 36.8, 10.1), 1e-9);
    }

    @Test
    void garderLaDistanceRouteSiElleEstPlausible() {
        var d = ReglesAnnonce.distanceRetenue(new BigDecimal("270.36"), 165, 233);
        assertEquals(new BigDecimal("270.4"), d.km());
        assertEquals(165, d.dureeMin());
        assertFalse(d.estimee());
    }

    @Test
    void estimerLaDistanceQuandLaRouteEstAbsenteOuIncoherente() {
        var absente = ReglesAnnonce.distanceRetenue(null, null, 100);
        assertTrue(absente.estimee());
        assertEquals(new BigDecimal("130.0"), absente.km());
        assertNull(absente.dureeMin());

        assertTrue(ReglesAnnonce.distanceRetenue(new BigDecimal("10"), 10, 100).estimee());    // trop courte
        assertTrue(ReglesAnnonce.distanceRetenue(new BigDecimal("900"), 600, 100).estimee());  // trop longue
    }

    @Test
    void uneAnnonceEstAnnulableTantQueLaCourseNaPasCommence() {
        assertTrue(StatutAnnonce.PUBLIEE.annulable());
        assertTrue(StatutAnnonce.OFFRES_RECUES.annulable());
        assertTrue(StatutAnnonce.CONFIRMEE.annulable());      // commission rendue au transporteur
        assertFalse(StatutAnnonce.EN_COURS.annulable());
        assertFalse(StatutAnnonce.LIVREE.annulable());
        assertFalse(StatutAnnonce.EXPIREE.annulable());
        assertFalse(StatutAnnonce.ANNULEE.annulable());
    }
}
