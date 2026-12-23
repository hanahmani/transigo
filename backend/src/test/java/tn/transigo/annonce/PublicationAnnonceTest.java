package tn.transigo.annonce;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import tn.transigo.annonce.Listes.*;
import tn.transigo.annonce.dto.AnnonceDtos.AnnonceDto;
import tn.transigo.annonce.dto.AnnonceDtos.AnnonceRequest;
import tn.transigo.annonce.dto.AnnonceDtos.LieuRequest;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.notification.NotificationService;
import tn.transigo.offre.OffreRepository;
import tn.transigo.offre.OffreService;
import tn.transigo.referentiel.Activite;
import tn.transigo.referentiel.CategorieVehiculeRepository;
import tn.transigo.referentiel.Pays;
import tn.transigo.referentiel.PaysRepository;
import tn.transigo.utilisateur.UtilisateurRepository;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** Publication d'une annonce pour les quatre services, sur un trajet à l'intérieur de la Tunisie. */
class PublicationAnnonceTest {

    private static final LocalDate DEMAIN = LocalDate.of(2026, 12, 24);
    private static final LieuRequest SFAX = new LieuRequest("Sfax, Gouvernorat Sfax, Tunisie", "TN", 34.7394361, 10.7604024);
    private static final LieuRequest SOUSSE = new LieuRequest("Sousse, Gouvernorat Sousse, Tunisie", "TN", 35.8288284, 10.6405254);

    private final AnnonceRepository annonces = mock(AnnonceRepository.class);
    private final PaysRepository pays = mock(PaysRepository.class);
    private final ApplicationEventPublisher evenements = mock(ApplicationEventPublisher.class);
    private AnnonceService service;

    @BeforeEach
    void preparer() {
        Pays tunisie = mock(Pays.class);
        when(tunisie.getCode()).thenReturn("TN");
        when(pays.findByCodeAndActifTrue("TN")).thenReturn(Optional.of(tunisie));
        when(annonces.save(any(Annonce.class))).thenAnswer(i -> i.getArgument(0));
        service = new AnnonceService(annonces, mock(UtilisateurRepository.class), pays, mock(CategorieVehiculeRepository.class),
                mock(Compatibilite.class), mock(OffreService.class), mock(OffreRepository.class), mock(NotificationService.class),
                evenements, Clock.fixed(Instant.parse("2026-12-23T12:00:00Z"), ZoneOffset.UTC));
    }

    private static AnnonceRequest requete(Activite activite, LieuRequest arrivee, DetailsAnnonce d) {
        return new AnnonceRequest(activite, DEMAIN, activite == Activite.BUS ? LocalTime.of(8, 0) : null, null, null, SFAX, arrivee,
                List.of(), new BigDecimal("134"), 107, "", d.marchandise(), d.demenagement(), d.remorquage(), d.bus());
    }

    private void publier(AnnonceRequest req) {
        AnnonceDto a = service.publier(req, 1L);
        assertEquals(StatutAnnonce.PUBLIEE, a.statut());
        assertEquals(req.activite(), a.activite());
        verify(evenements).publishEvent(any(AnnoncePubliee.class));
    }

    @Test
    void marchandise() {
        publier(requete(Activite.MARCHANDISE, SOUSSE, new DetailsAnnonce(new DetailsAnnonce.Marchandise(
                NatureMarchandise.COLIS_PALETTES, Conditionnement.PALETTES, 2500, null, null, Set.of()), null, null, null)));
    }

    @Test
    void demenagement() {
        publier(requete(Activite.DEMENAGEMENT, SOUSSE, new DetailsAnnonce(null, new DetailsAnnonce.Demenagement(
                TypeBiens.STUDIO, 0, false, 2, true, null, Set.of(), Set.of()), null, null)));
    }

    @Test
    void remorquage() {
        publier(requete(Activite.REMORQUAGE, SOUSSE, new DetailsAnnonce(null, null, new DetailsAnnonce.Remorquage(
                ServiceRemorquage.REMORQUAGE, VehiculeRemorque.VOITURE, Set.of(), 1), null)));
    }

    @Test
    void depannageSurPlaceSansLieuDArrivee() {
        publier(requete(Activite.REMORQUAGE, null, new DetailsAnnonce(null, null, new DetailsAnnonce.Remorquage(
                ServiceRemorquage.DEPANNAGE_SUR_PLACE, VehiculeRemorque.VOITURE, Set.of(), 0), null)));
    }

    @Test
    void bus() {
        publier(requete(Activite.BUS, SOUSSE, new DetailsAnnonce(null, null, null, new DetailsAnnonce.Bus(
                45, 1, TypeVoyage.EXCURSION, false, Set.of()))));
    }

    @Test
    void refuseUnDepartEtUneArriveeIdentiques() {
        AnnonceRequest req = requete(Activite.MARCHANDISE, SFAX, new DetailsAnnonce(new DetailsAnnonce.Marchandise(
                NatureMarchandise.COLIS_PALETTES, Conditionnement.PALETTES, 2500, null, null, Set.of()), null, null, null));
        assertEquals("LIEUX_IDENTIQUES", assertThrows(ApiException.class, () -> service.publier(req, 1L)).getCode());
        verify(annonces, never()).save(any());
    }
}
