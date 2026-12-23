package tn.transigo.offre;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.function.Executable;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import tn.transigo.annonce.Annonce;
import tn.transigo.annonce.AnnonceRepository;
import tn.transigo.annonce.AnnonceService;
import tn.transigo.annonce.Compatibilite;
import tn.transigo.annonce.Lieu;
import tn.transigo.annonce.StatutAnnonce;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.flotte.Vehicule;
import tn.transigo.notification.NotificationService;
import tn.transigo.notification.TypeNotification;
import tn.transigo.offre.dto.OffreDtos.OccupationDto;
import tn.transigo.offre.dto.OffreDtos.OffreDto;
import tn.transigo.offre.dto.OffreDtos.OffreRequest;
import tn.transigo.portefeuille.*;
import tn.transigo.referentiel.Activite;
import tn.transigo.referentiel.CategorieVehicule;
import tn.transigo.referentiel.CategorieVehiculeRepository;
import tn.transigo.referentiel.PaysRepository;
import tn.transigo.transporteur.ProfilTransporteur;
import tn.transigo.transporteur.ProfilTransporteurRepository;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

/**
 * Vie d'une course avec deux transporteurs (7 et 8) et le client 3 : choix d'une offre, commission de 5 %,
 * départ, livraison, clôture et annulation. Les règles sont réelles ; seule la base est simulée en mémoire.
 */
class ParcoursCourseTest {

    private static final Long CLIENT = 3L;
    private static final Long ALI = 7L;
    private static final Long SOCIETE = 8L;

    private final OffreRepository offres = mock(OffreRepository.class);
    private final AnnonceRepository annonces = mock(AnnonceRepository.class);
    private final ProfilTransporteurRepository profils = mock(ProfilTransporteurRepository.class);
    private final NotificationService notifications = mock(NotificationService.class);
    private final PortefeuilleRepository portefeuilles = mock(PortefeuilleRepository.class);
    private final MouvementRepository mouvements = mock(MouvementRepository.class);
    private final Compatibilite compatibilite = mock(Compatibilite.class);
    private final Map<Long, Portefeuille> soldes = new HashMap<>();
    private final List<MouvementPortefeuille> enregistres = new ArrayList<>();
    /** Offres en attente d'Ali sur d'autres annonces : annonce, devise, prix. */
    private final List<Object[]> autresEnAttente = new ArrayList<>();
    private final Annonce annonce = spy(new Annonce());
    private Offre offreAli;
    private Offre offreSociete;

    @BeforeEach
    void preparer() {
        doReturn(41L).when(annonce).getId();
        Utilisateur client = utilisateur(CLIENT, "Sami", "Client");
        annonce.setClient(client);
        annonce.setActivite(Activite.BUS);
        annonce.setStatut(StatutAnnonce.OFFRES_RECUES);
        annonce.setDateTransport(LocalDate.of(2026, 12, 26));
        annonce.setDepart(new Lieu("Sfax", "TN", new BigDecimal("34.7"), new BigDecimal("10.7")));
        offreAli = offre(70L, utilisateur(ALI, "Ali", "Trabelsi"));
        offreSociete = offre(80L, utilisateur(SOCIETE, "Hedi", "Karoui"));
        ProfilTransporteur profil = mock(ProfilTransporteur.class);
        when(profil.isSociete()).thenReturn(true);
        when(profil.getRaisonSociale()).thenReturn("Trans Sahel SARL");
        when(profils.findById(any())).thenReturn(Optional.empty());
        when(profils.findById(SOCIETE)).thenReturn(Optional.of(profil));

        List<Offre> toutes = List.of(offreAli, offreSociete);
        when(annonces.verrouiller(41L)).thenReturn(Optional.of(annonce));
        when(annonces.findWithDetailsById(41L)).thenReturn(Optional.of(annonce));
        when(offres.annonceDe(anyLong())).thenReturn(Optional.of(41L));
        for (Offre o : toutes) {
            when(offres.findWithDetailsById(o.getId())).thenReturn(Optional.of(o));
        }
        when(offres.save(any(Offre.class))).thenAnswer(i -> i.getArgument(0));
        when(offres.findByAnnonceIdAndTransporteurId(eq(41L), anyLong())).thenAnswer(i ->
                toutes.stream().filter(o -> o.getTransporteur().getId().equals(i.getArgument(1))).findFirst());
        when(offres.findByAnnonceIdAndStatut(eq(41L), any())).thenAnswer(i ->
                toutes.stream().filter(o -> o.getStatut() == i.getArgument(1)).toList());
        when(offres.findByAnnonceIdAndStatutInOrderByPrixAsc(eq(41L), any())).thenAnswer(i ->
                toutes.stream().filter(o -> ((Collection<?>) i.getArgument(1)).contains(o.getStatut())).toList());

        when(offres.enAttente(anyLong())).thenAnswer(i -> {
            List<Object[]> lignes = new ArrayList<>(autresEnAttente);
            toutes.stream().filter(o -> o.getStatut() == StatutOffre.ENVOYEE && o.getTransporteur().getId().equals(i.getArgument(0)))
                    .forEach(o -> lignes.add(new Object[]{41L, o.getDevise(), o.getPrix()}));
            return lignes;
        });

        when(portefeuilles.existsByTransporteurIdAndDevise(anyLong(), anyString())).thenReturn(true);
        when(portefeuilles.verrouiller(anyLong(), anyString())).thenAnswer(i -> Optional.of(portefeuille(i.getArgument(0))));
        when(portefeuilles.findByTransporteurIdAndDevise(anyLong(), anyString())).thenAnswer(i -> Optional.of(portefeuille(i.getArgument(0))));
        when(mouvements.save(any(MouvementPortefeuille.class))).thenAnswer(i -> {
            enregistres.add(i.getArgument(0));
            return i.getArgument(0);
        });
        solde(ALI, "100.00");
    }

    private Portefeuille portefeuille(Long transporteur) {
        return soldes.computeIfAbsent(transporteur, id -> new Portefeuille(id, "TND"));
    }

    /** Le solde ne se modifie que par des mouvements ; le test le fixe directement. */
    private void solde(Long transporteur, String montant) {
        try {
            Field champ = Portefeuille.class.getDeclaredField("solde");
            champ.setAccessible(true);
            champ.set(portefeuille(transporteur), new BigDecimal(montant));
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }

    private static Utilisateur utilisateur(Long id, String prenom, String nom) {
        Utilisateur u = mock(Utilisateur.class);
        when(u.getId()).thenReturn(id);
        when(u.getPrenom()).thenReturn(prenom);
        when(u.getNom()).thenReturn(nom);
        when(u.getTelephone()).thenReturn("+2162200000" + id);
        return u;
    }

    private Offre offre(Long id, Utilisateur transporteur) {
        CategorieVehicule categorie = mock(CategorieVehicule.class);
        Vehicule v = mock(Vehicule.class);
        when(v.getId()).thenReturn(id);
        when(v.getCategorie()).thenReturn(categorie);
        when(v.getActivite()).thenReturn(Activite.BUS);
        when(v.getEquipements()).thenReturn(Set.of());
        when(v.getImmatriculation()).thenReturn("214 TU 8812");
        Offre o = spy(new Offre());
        doReturn(id).when(o).getId();
        o.setAnnonce(annonce);
        o.setTransporteur(transporteur);
        o.setVehicule(v);
        o.setPrix(new BigDecimal("400.00"));
        o.setDevise("TND");
        o.setDateProposee(LocalDate.of(2026, 12, 26));
        return o;
    }

    /** Le service, à un instant donné (UTC), avec un taux de commission. */
    private OffreService le(String instant, String taux) {
        Clock horloge = Clock.fixed(Instant.parse(instant), ZoneOffset.UTC);
        PortefeuilleService portefeuille = new PortefeuilleService(portefeuilles, mouvements, mock(UtilisateurRepository.class),
                notifications, offres, new BigDecimal(taux));
        PaysRepository pays = mock(PaysRepository.class);
        when(pays.findById(any())).thenReturn(Optional.empty()); // devise par défaut : TND
        return new OffreService(offres, annonces, mock(UtilisateurRepository.class), profils, pays, compatibilite,
                portefeuille, notifications, horloge);
    }

    private OffreService le(String instant) {
        return le(instant, "5");
    }

    private static final String VEILLE = "2026-12-23T12:00:00Z";
    private static final String JOUR_PREVU = "2026-12-26T08:00:00Z";

    private static ApiException refuse(String code, Executable action) {
        ApiException e = assertThrows(ApiException.class, action);
        assertEquals(code, e.getCode());
        return e;
    }

    private void prevenu(Long utilisateur, TypeNotification type, int fois) {
        verify(notifications, times(fois)).notifier(eq(utilisateur), eq(type), any(), any());
    }

    // ---------- Choix d'une offre ----------

    @Test
    void accepterUneOffreRefuseLesAutresEtPrevientLeursTransporteurs() {
        le(VEILLE).accepter(70L, CLIENT);
        assertEquals(StatutOffre.ACCEPTEE, offreAli.getStatut());
        assertEquals(StatutOffre.REFUSEE, offreSociete.getStatut());
        assertEquals(StatutAnnonce.CONFIRMEE, annonce.getStatut());
        prevenu(ALI, TypeNotification.OFFRE_ACCEPTEE, 1);
        prevenu(SOCIETE, TypeNotification.OFFRE_REFUSEE, 1);
        prevenu(ALI, TypeNotification.OFFRE_REFUSEE, 0);
    }

    @Test
    void uneSecondeAcceptationEstRefuseeSansNouvelleCommission() {
        OffreService service = le(VEILLE);
        service.accepter(70L, CLIENT);
        refuse("OFFRE_INDISPONIBLE", () -> service.accepter(80L, CLIENT));
        refuse("OFFRE_INDISPONIBLE", () -> service.accepter(70L, CLIENT));
        assertEquals(1, enregistres.size());
        assertEquals(new BigDecimal("80.00"), portefeuille(ALI).getSolde()); // 100 - 5 % de 400
    }

    /** Régression : sans verrou, deux acceptations simultanées lisaient toutes deux une annonce encore ouverte. */
    @Test
    void lAnnonceEstVerrouilleeAvantDeLireLOffre() {
        OffreService service = le(JOUR_PREVU);
        service.accepter(70L, CLIENT);
        service.demarrer(70L, ALI, false);
        service.livrer(70L, ALI);
        var ordre = inOrder(annonces, offres);
        for (int i = 0; i < 3; i++) {
            ordre.verify(annonces).verrouiller(41L);
            ordre.verify(offres).findWithDetailsById(70L);
        }
    }

    @Test
    void unAutreClientNePeutPasAccepter() {
        refuse("OFFRE_INTROUVABLE", () -> le(VEILLE).accepter(70L, 99L));
        assertEquals(StatutOffre.ENVOYEE, offreAli.getStatut());
    }

    // ---------- Nom du transporteur ----------

    @Test
    void leNomCompletNApparaitQuApresLaConfirmation() {
        OffreService service = le(VEILLE);
        List<OffreDto> avant = service.offresDeLAnnonce(41L, CLIENT);
        assertEquals(List.of("Ali T.", "Hedi K."), avant.stream().map(o -> o.transporteur().nom()).toList());
        assertTrue(avant.stream().allMatch(o -> o.contact() == null));

        assertEquals("Ali Trabelsi", service.accepter(70L, CLIENT).contact().nom());
        assertEquals(List.of("Ali Trabelsi"), service.offresDeLAnnonce(41L, CLIENT).stream().map(o -> o.transporteur().nom()).toList());
    }

    @Test
    void uneSocieteApparaitAvecSaRaisonSocialeApresLaConfirmation() {
        OffreDto o = le(VEILLE).accepter(80L, CLIENT);
        assertEquals("Trans Sahel SARL", o.contact().nom());
        assertEquals("Trans Sahel SARL", o.transporteur().nom());
        assertNotNull(o.contact().telephone());
    }

    // ---------- Commission ----------

    private void envoyer(OffreService service) {
        envoyer(service, "400");
    }

    private void envoyer(OffreService service, String prix) {
        Vehicule v = offreAli.getVehicule();
        when(compatibilite.de(ALI)).thenReturn(new Compatibilite.Capacites(Set.of(Activite.BUS), Set.of("TN"), 0, 60, Set.of(), List.of(v)));
        annonce.setDetails(new tn.transigo.annonce.DetailsAnnonce(null, null, null, null));
        annonce.setArrivee(annonce.getDepart());
        service.envoyer(41L, new OffreRequest(new BigDecimal(prix), LocalDate.of(2026, 12, 26), null, v.getId(), null), ALI);
    }

    @Test
    void leSoldeDoitCouvrirLaCommissionPourEnvoyerUneOffre() {
        solde(ALI, "20.00");
        envoyer(le(VEILLE));                                             // exactement 5 % de 400
        solde(ALI, "19.99");
        refuse("SOLDE_INSUFFISANT", () -> envoyer(le(VEILLE)));
        assertDoesNotThrow(() -> envoyer(le(VEILLE, "0")));              // offre de lancement
        solde(ALI, "-1.00");
        refuse("SOLDE_NEGATIF", () -> envoyer(le(VEILLE, "0")));
        assertTrue(enregistres.isEmpty());                               // rien n'est prélevé à l'envoi
    }

    @Test
    void sansCommissionAucunMouvementNEstCree() {
        le(VEILLE, "0").accepter(70L, CLIENT);
        assertTrue(enregistres.isEmpty());
        assertEquals(new BigDecimal("100.00"), portefeuille(ALI).getSolde());
    }

    @Test
    void lAnnulationParLeClientRendLaCommissionEtPrevientLeTransporteur() {
        OffreService service = le(VEILLE);
        service.accepter(70L, CLIENT);
        annonce.setStatut(StatutAnnonce.ANNULEE);
        service.surAnnulationAnnonce(annonce);
        service.surAnnulationAnnonce(annonce); // un second passage ne rembourse pas deux fois
        assertEquals(StatutOffre.ANNULEE, offreAli.getStatut());
        assertEquals(new BigDecimal("100.00"), portefeuille(ALI).getSolde());
        assertEquals(List.of(TypeMouvement.COMMISSION, TypeMouvement.REMBOURSEMENT),
                enregistres.stream().map(MouvementPortefeuille::getType).toList());
        prevenu(ALI, TypeNotification.COURSE_ANNULEE, 1);
        refuse("COURSE_NON_DEMARRABLE", () -> service.demarrer(70L, ALI, true));
    }

    // ---------- Départ et livraison ----------

    @Test
    void unDepartAnticipeDoitEtreConfirme() {
        OffreService service = le(VEILLE);
        service.accepter(70L, CLIENT);
        assertTrue(service.monOffre(41L, ALI).departAnticipe());
        ApiException e = refuse("DEPART_ANTICIPE", () -> service.demarrer(70L, ALI, false));
        assertEquals(Map.of("date", "2026-12-26"), e.getDetails());
        assertEquals(StatutAnnonce.CONFIRMEE, annonce.getStatut());
        assertNull(annonce.getDemarreeLe());

        service.demarrer(70L, ALI, true);
        assertEquals(StatutAnnonce.EN_COURS, annonce.getStatut());
        assertEquals(Instant.parse(VEILLE), annonce.getDemarreeLe());
        prevenu(CLIENT, TypeNotification.COURSE_DEMARREE, 1);
    }

    @Test
    void leJourPrevuOuApresAucuneConfirmationDeDate() {
        for (String jour : List.of(JOUR_PREVU, "2026-12-28T08:00:00Z")) {
            annonce.setStatut(StatutAnnonce.CONFIRMEE);
            offreAli.setStatut(StatutOffre.ACCEPTEE);
            assertFalse(le(jour).monOffre(41L, ALI).departAnticipe());
            assertDoesNotThrow(() -> le(jour).demarrer(70L, ALI, false));
        }
    }

    @Test
    void laDateDuJourEstCelleDuLieuDeDepart() {
        annonce.setStatut(StatutAnnonce.CONFIRMEE);
        offreAli.setStatut(StatutOffre.ACCEPTEE);
        String minuitTrente = "2026-12-25T23:30:00Z"; // 26/12 à 0 h 30 à Tunis, encore le 25 à Londres
        assertFalse(le(minuitTrente).monOffre(41L, ALI).departAnticipe());
        annonce.setDepart(new Lieu("Londres", "GB", new BigDecimal("51.5"), new BigDecimal("0")));
        assertTrue(le(minuitTrente).monOffre(41L, ALI).departAnticipe());
    }

    @Test
    void onNeLivrePasUneCourseNonCommenceeEtOnNeLivreQuUneFois() {
        OffreService service = le(JOUR_PREVU);
        refuse("COURSE_PAS_EN_COURS", () -> service.livrer(70L, ALI));
        service.accepter(70L, CLIENT);
        refuse("COURSE_PAS_EN_COURS", () -> service.livrer(70L, ALI));
        service.demarrer(70L, ALI, false);
        refuse("COURSE_NON_DEMARRABLE", () -> service.demarrer(70L, ALI, false));
        service.livrer(70L, ALI);
        assertEquals(Instant.parse(JOUR_PREVU), annonce.getLivreeLe());
        refuse("COURSE_PAS_EN_COURS", () -> service.livrer(70L, ALI));
        prevenu(CLIENT, TypeNotification.COURSE_LIVREE, 1);
        service.cloturer(41L, CLIENT);
        assertEquals(StatutAnnonce.CLOTUREE, annonce.getStatut());
    }

    @Test
    void unTransporteurNeToucheJamaisLaCourseDUnAutre() {
        OffreService service = le(JOUR_PREVU);
        service.accepter(70L, CLIENT);
        refuse("OFFRE_INTROUVABLE", () -> service.demarrer(70L, SOCIETE, true));
        refuse("COURSE_NON_DEMARRABLE", () -> service.demarrer(80L, SOCIETE, true)); // sa propre offre, refusée
        service.demarrer(70L, ALI, false);
        refuse("OFFRE_INTROUVABLE", () -> service.livrer(70L, SOCIETE));
        refuse("COURSE_PAS_EN_COURS", () -> service.livrer(80L, SOCIETE));
        assertEquals(StatutAnnonce.EN_COURS, annonce.getStatut());
    }

    @Test
    void uneOffreAccepteeNeSeRetirePlus() {
        OffreService service = le(VEILLE);
        service.accepter(70L, CLIENT);
        refuse("OFFRE_CLOSE", () -> service.retirer(70L, ALI));
    }

    // ---------- Commission à 10 % ----------

    @Test
    void aDixPourCentLeSoldeEstVerifieALEnvoiEtPreleveUneFoisALaConfirmation() {
        solde(ALI, "39.99");
        refuse("SOLDE_INSUFFISANT", () -> envoyer(le(VEILLE, "10")));
        solde(ALI, "40.00");
        envoyer(le(VEILLE, "10"));
        assertTrue(enregistres.isEmpty());                               // rien à l'envoi

        OffreService service = le(VEILLE, "10");
        service.accepter(70L, CLIENT);
        refuse("OFFRE_INDISPONIBLE", () -> service.accepter(70L, CLIENT));
        refuse("OFFRE_INDISPONIBLE", () -> service.accepter(80L, CLIENT));
        service.demarrer(70L, ALI, true);
        service.livrer(70L, ALI);
        service.cloturer(41L, CLIENT);
        assertEquals(1, enregistres.size());                             // ni au départ, ni à la livraison, ni à la clôture
        assertEquals(new BigDecimal("-40.00"), enregistres.get(0).getMontant());
        assertEquals(new BigDecimal("40.00"), offreAli.getCommission());
        assertEquals(new BigDecimal("0.00"), portefeuille(ALI).getSolde());
    }

    @Test
    void uneOffreNonRetenueNePaieRien() {
        solde(SOCIETE, "50.00");
        le(VEILLE, "10").accepter(70L, CLIENT);
        assertEquals(new BigDecimal("50.00"), portefeuille(SOCIETE).getSolde());
        assertNull(offreSociete.getCommission());
    }

    @Test
    void lAnnulationParLeClientRembourseUneSeuleFois() {
        OffreService service = le(VEILLE, "10");
        AnnonceService clientService = new AnnonceService(annonces, mock(UtilisateurRepository.class), mock(PaysRepository.class),
                mock(CategorieVehiculeRepository.class), compatibilite, service, offres, notifications,
                mock(ApplicationEventPublisher.class), Clock.fixed(Instant.parse(VEILLE), ZoneOffset.UTC));
        annonce.setArrivee(annonce.getDepart());
        service.accepter(70L, CLIENT);
        assertEquals(new BigDecimal("60.00"), portefeuille(ALI).getSolde());
        clientService.annuler(41L, CLIENT);
        refuse("ANNULATION_IMPOSSIBLE", () -> clientService.annuler(41L, CLIENT));
        assertEquals(new BigDecimal("100.00"), portefeuille(ALI).getSolde());
        assertEquals(List.of(TypeMouvement.COMMISSION, TypeMouvement.REMBOURSEMENT),
                enregistres.stream().map(MouvementPortefeuille::getType).toList());
    }

    // ---------- Montant réservé par les offres en attente ----------

    /** Cas signalé : 100 DT, une offre en attente à 800 DT (commission 80), puis une autre à 500 DT (commission 50). */
    @Test
    void lesAutresOffresEnAttenteReserventLeurCommission() {
        autresEnAttente.add(new Object[]{42L, "TND", new BigDecimal("800.00")});
        ApiException e = refuse("SOLDE_INSUFFISANT", () -> envoyer(le(VEILLE, "10"), "500"));
        assertEquals(Map.of("devise", "TND", "disponible", new BigDecimal("20.00"), "necessaire", new BigDecimal("50.00")), e.getDetails());
        assertEquals(new BigDecimal("400.00"), offreAli.getPrix());      // l'offre n'a pas été modifiée
        envoyer(le(VEILLE, "10"), "200");                                // exactement les 20 DT restants
        assertTrue(enregistres.isEmpty());                               // toujours aucun prélèvement

        autresEnAttente.clear();                                         // retirée, refusée ou expirée : montant libéré
        assertDoesNotThrow(() -> envoyer(le(VEILLE, "10"), "500"));
    }

    @Test
    void modifierUneOffreNeComptePasSonAncienneCommission() {
        assertEquals(StatutOffre.ENVOYEE, offreAli.getStatut());         // déjà 400 DT en attente, soit 40 DT réservés
        assertDoesNotThrow(() -> envoyer(le(VEILLE, "10"), "1000"));     // 100 DT de commission pour 100 DT de solde
        refuse("SOLDE_INSUFFISANT", () -> envoyer(le(VEILLE, "10"), "1000.10"));
    }

    @Test
    void uneOffreDansUneAutreDeviseNeReserveRien() {
        autresEnAttente.add(new Object[]{42L, "EUR", new BigDecimal("800.00")});
        assertDoesNotThrow(() -> envoyer(le(VEILLE, "10"), "1000"));
    }

    @Test
    void uneOffreRetireeOuRefuseeLibereSonMontant() {
        OffreService service = le(VEILLE, "10");
        assertEquals(new BigDecimal("40.00"), soldeAli("10").reserve());
        service.retirer(70L, ALI);
        assertEquals(new BigDecimal("0.00"), soldeAli("10").reserve());
        offreAli.setStatut(StatutOffre.ENVOYEE);
        service.accepter(80L, CLIENT);                                   // une autre offre est choisie
        assertEquals(new BigDecimal("100.00"), soldeAli("10").disponible());
    }

    @Test
    void lePortefeuilleMontreSoldeReserveEtDisponible() {
        autresEnAttente.add(new Object[]{42L, "TND", new BigDecimal("300.00")});
        PortefeuilleService.SoldeDto s = soldeAli("10");
        assertEquals(List.of(new BigDecimal("100.00"), new BigDecimal("70.00"), new BigDecimal("30.00")),
                List.of(s.solde(), s.reserve(), s.disponible()));
        le(VEILLE, "10").accepter(70L, CLIENT);                          // la réserve devient un prélèvement
        s = soldeAli("10");
        assertEquals(List.of(new BigDecimal("60.00"), new BigDecimal("30.00"), new BigDecimal("30.00")),
                List.of(s.solde(), s.reserve(), s.disponible()));
    }

    /** Deux envois simultanés : le solde n'est jamais lu avant le verrou, ni les offres en attente. */
    @Test
    void lePortefeuilleEstVerrouilleAvantLeCalcul() {
        envoyer(le(VEILLE, "10"));
        verify(portefeuilles, never()).findByTransporteurIdAndDevise(any(), any());
        var ordre = inOrder(portefeuilles, offres);
        ordre.verify(portefeuilles).verrouiller(ALI, "TND");
        ordre.verify(offres).enAttente(ALI);
        ordre.verify(offres).save(any());
    }

    /** Règle actuelle, en attente de décision : un ajustement après l'envoi n'empêche jamais le client de confirmer. */
    @Test
    void unSoldeDevenuInsuffisantNeBloquePasLeClient() {
        envoyer(le(VEILLE, "10"));
        solde(ALI, "10.00");
        le(VEILLE, "10").accepter(70L, CLIENT);
        assertEquals(StatutAnnonce.CONFIRMEE, annonce.getStatut());
        assertEquals(new BigDecimal("-30.00"), portefeuille(ALI).getSolde());
    }

    @SuppressWarnings("unchecked")
    private PortefeuilleService.SoldeDto soldeAli(String taux) {
        Page<MouvementPortefeuille> vide = mock(Page.class);
        when(vide.getContent()).thenReturn(List.of());
        when(mouvements.findByPortefeuilleTransporteurIdOrderByCreeLeDesc(eq(ALI), any())).thenReturn(vide);
        when(portefeuilles.findByTransporteurIdOrderByDevise(ALI)).thenReturn(List.of(portefeuille(ALI)));
        return new PortefeuilleService(portefeuilles, mouvements, mock(UtilisateurRepository.class), notifications, offres,
                new BigDecimal(taux)).monPortefeuille(ALI, 0).soldes().get(0);
    }

    /** PROBLÈME CONNU : le taux lu à la confirmation est appliqué, contrairement aux conditions d'utilisation (« Tarifs »). */
    @Test
    @Disabled("En attente de l'accord de l'équipe : le taux n'est pas enregistré avec l'offre")
    void uneOffreGardeLeTauxEnVigueurALEnvoi() {
        envoyer(le(VEILLE, "10"));
        le(VEILLE, "20").accepter(70L, CLIENT);                          // le taux a changé entre-temps
        assertEquals(new BigDecimal("40.00"), offreAli.getCommission());
    }

    // ---------- Mes offres ----------

    @Test
    @SuppressWarnings("unchecked")
    void uneCourseClotureeEstLueDansTermineesEtPlusDansAcceptees() {
        Page<Offre> vide = mock(Page.class);
        when(vide.getContent()).thenReturn(List.of());
        when(offres.coursesNonCloturees(eq(ALI), any())).thenReturn(vide);
        when(offres.terminees(eq(ALI), any(), any())).thenReturn(vide);
        OffreService service = le(VEILLE);
        service.mesOffres(ALI, OffreService.Onglet.ACCEPTEES, 0);
        service.mesOffres(ALI, OffreService.Onglet.AUTRES, 0);
        verify(offres).coursesNonCloturees(eq(ALI), any());
        verify(offres).terminees(eq(ALI), eq(EnumSet.of(StatutOffre.REFUSEE, StatutOffre.RETIREE, StatutOffre.EXPIREE, StatutOffre.ANNULEE)), any());
    }

    @Test
    void unVehiculeDejaPrisEstSignaleSansBloquerLOffre() {
        when(offres.occupations(ALI)).thenReturn(List.<Object[]>of(new Object[]{70L, LocalDate.of(2026, 12, 26), 99L}));
        assertEquals(List.of(new OccupationDto(70L, LocalDate.of(2026, 12, 26), 99L)), le(VEILLE).occupations(ALI));
        assertDoesNotThrow(() -> envoyer(le(VEILLE))); // même véhicule, même jour : l'offre part quand même
    }
}
