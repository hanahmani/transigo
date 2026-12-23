package tn.transigo.annonce;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.annonce.dto.AnnonceDtos.AnnonceDto;
import tn.transigo.annonce.dto.AnnonceDtos.AnnonceRequest;
import tn.transigo.annonce.dto.AnnonceDtos.FilInfoDto;
import tn.transigo.annonce.dto.AnnonceDtos.LieuRequest;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.notification.NotificationService;
import tn.transigo.notification.TypeNotification;
import tn.transigo.offre.OffreRepository;
import tn.transigo.offre.OffreService;
import tn.transigo.offre.StatutOffre;
import tn.transigo.referentiel.Activite;
import tn.transigo.referentiel.CategorieVehicule;
import tn.transigo.referentiel.CategorieVehiculeRepository;
import tn.transigo.referentiel.Pays;
import tn.transigo.referentiel.PaysRepository;
import tn.transigo.transporteur.DossierDtos.PageDto;
import tn.transigo.utilisateur.UtilisateurRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;

@Service
@Transactional
public class AnnonceService {

    private static final Logger log = LoggerFactory.getLogger(AnnonceService.class);
    private static final int TAILLE_PAGE = 20;

    /** Onglets de « Mes annonces ». */
    public enum Onglet {
        OUVERTES(EnumSet.of(StatutAnnonce.PUBLIEE, StatutAnnonce.OFFRES_RECUES)),
        /** Une course livrée y reste tant que le client ne l'a pas clôturée. */
        CONFIRMEES(EnumSet.of(StatutAnnonce.CONFIRMEE, StatutAnnonce.EN_COURS, StatutAnnonce.LIVREE)),
        /** Rappel du tableau de bord : livraisons que le client doit confirmer. */
        A_CLOTURER(EnumSet.of(StatutAnnonce.LIVREE)),
        TERMINEES(EnumSet.of(StatutAnnonce.CLOTUREE)),
        ARCHIVEES(EnumSet.of(StatutAnnonce.ANNULEE, StatutAnnonce.EXPIREE));

        final Set<StatutAnnonce> statuts;

        Onglet(Set<StatutAnnonce> statuts) {
            this.statuts = statuts;
        }
    }

    /** Filtres facultatifs du fil des transporteurs. */
    public record FiltresFil(Activite activite, LocalDate dateMax, BigDecimal distanceMax) {
    }

    private final AnnonceRepository annonces;
    private final UtilisateurRepository utilisateurs;
    private final PaysRepository paysRepository;
    private final CategorieVehiculeRepository categories;
    private final Compatibilite compatibilite;
    private final OffreService offreService;
    private final OffreRepository offres;
    private final NotificationService notifications;
    private final ApplicationEventPublisher evenements;
    private final Clock clock;

    public AnnonceService(AnnonceRepository annonces, UtilisateurRepository utilisateurs, PaysRepository paysRepository,
                          CategorieVehiculeRepository categories, Compatibilite compatibilite, OffreService offreService,
                          OffreRepository offres, NotificationService notifications,
                          ApplicationEventPublisher evenements, Clock clock) {
        this.annonces = annonces;
        this.utilisateurs = utilisateurs;
        this.paysRepository = paysRepository;
        this.categories = categories;
        this.compatibilite = compatibilite;
        this.offreService = offreService;
        this.offres = offres;
        this.notifications = notifications;
        this.evenements = evenements;
        this.clock = clock;
    }

    // ---------- Client ----------

    public AnnonceDto publier(AnnonceRequest req, Long clientId) {
        if (annonces.countByClientIdAndStatutIn(clientId, StatutAnnonce.OUVERTES) >= ReglesAnnonce.ANNONCES_OUVERTES_MAX) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TROP_D_ANNONCES",
                    "Vous avez déjà " + ReglesAnnonce.ANNONCES_OUVERTES_MAX + " annonces en cours : annulez-en une avant d'en publier une autre");
        }
        DetailsAnnonce details = ReglesAnnonce.details(req);
        ReglesAnnonce.verifierDates(req, LocalDate.now(clock));

        Lieu depart = lieu(req.depart());
        Lieu arrivee;
        ReglesAnnonce.Distance distance;
        if (ReglesAnnonce.arriveeRequise(req)) {
            if (req.arrivee() == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "ARRIVEE_REQUISE", "Indiquez le lieu d'arrivée");
            }
            arrivee = lieu(req.arrivee());
            ReglesAnnonce.verifierLieux(depart, arrivee);
            double volOiseau = ReglesAnnonce.volOiseauKm(depart.getLat().doubleValue(), depart.getLng().doubleValue(),
                    arrivee.getLat().doubleValue(), arrivee.getLng().doubleValue());
            distance = ReglesAnnonce.distanceRetenue(req.distanceKm(), req.dureeMin(), volOiseau);
        } else {
            arrivee = depart;      // dépannage sur place
            distance = new ReglesAnnonce.Distance(BigDecimal.ZERO.setScale(1), null, false);
        }

        Annonce a = new Annonce();
        a.setClient(utilisateurs.getReferenceById(clientId));
        a.setActivite(req.activite());
        a.setDateTransport(req.date());
        a.setHeure(req.heure());
        boolean retour = details.bus() != null && details.bus().allerRetour();
        a.setDateRetour(retour ? req.dateRetour() : null);
        a.setHeureRetour(retour ? req.heureRetour() : null);
        a.setDepart(depart);
        a.setArrivee(arrivee);
        a.setDistanceKm(distance.km());
        a.setDureeMin(distance.dureeMin());
        a.setDistanceEstimee(distance.estimee());
        a.getCategories().addAll(categoriesSouhaitees(req.categorieIds(), req.activite()));
        a.setPoidsKg(details.marchandise() != null ? details.marchandise().poidsKg() : null);
        a.setNbPlaces(details.bus() != null ? details.bus().nbPlaces() : null);
        a.setDetails(details);
        a.setCommentaire(req.commentaire() == null || req.commentaire().isBlank() ? null : req.commentaire().trim());
        a.setStatut(StatutAnnonce.PUBLIEE);
        a.setPublieeLe(Instant.now(clock));
        a = annonces.save(a);

        // Les transporteurs sont prévenus après l'enregistrement : un échec d'envoi n'annule pas l'annonce
        evenements.publishEvent(new AnnoncePubliee(a.getId()));
        return AnnonceDto.pourClient(a);
    }

    @Transactional(readOnly = true)
    public PageDto<AnnonceDto> mesAnnonces(Long clientId, Onglet onglet, int page) {
        Sort tri = onglet == Onglet.OUVERTES || onglet == Onglet.CONFIRMEES || onglet == Onglet.A_CLOTURER
                ? Sort.by("dateTransport").ascending().and(Sort.by("id"))
                : Sort.by("dateTransport").descending().and(Sort.by("id").descending());
        Page<Annonce> resultat = annonces.findByClientIdAndStatutIn(clientId, onglet.statuts,
                PageRequest.of(Math.max(page, 0), TAILLE_PAGE, tri));
        Map<Long, Long> nombres = new HashMap<>();
        if (!resultat.isEmpty()) {
            for (Object[] l : offres.nombresEnAttente(resultat.getContent().stream().map(Annonce::getId).toList())) {
                nombres.put((Long) l[0], (Long) l[1]);
            }
        }
        return page(resultat, a -> AnnonceDto.pourClient(a, nombres.getOrDefault(a.getId(), 0L), null));
    }

    @Transactional(readOnly = true)
    public AnnonceDto detailClient(Long id, Long clientId) {
        Annonce a = possedee(id, clientId);
        return AnnonceDto.pourClient(a, offres.countByAnnonceIdAndStatut(id, StatutOffre.ENVOYEE),
                offreService.transporteurRetenu(id));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public AnnonceDto annuler(Long id, Long clientId) {
        annonces.verrouiller(id);
        Annonce a = possedee(id, clientId);
        if (!a.getStatut().annulable()) {
            throw new ApiException(HttpStatus.CONFLICT, "ANNULATION_IMPOSSIBLE", "Cette annonce ne peut plus être annulée");
        }
        a.setStatut(StatutAnnonce.ANNULEE);
        a.setAnnuleeLe(Instant.now(clock));
        offreService.surAnnulationAnnonce(a);
        return AnnonceDto.pourClient(a);
    }

    // ---------- Transporteur ----------

    @Transactional(readOnly = true)
    public FilInfoDto infoFil(Long utilisateurId) {
        Compatibilite.Capacites c = compatibilite.de(utilisateurId);
        return new FilInfoDto(true, !c.activites().isEmpty(), List.copyOf(c.activites()));
    }

    @Transactional(readOnly = true)
    public PageDto<AnnonceDto> fil(Long utilisateurId, FiltresFil filtres, int page) {
        Compatibilite.Capacites c = compatibilite.de(utilisateurId);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), TAILLE_PAGE,
                Sort.by("dateTransport").ascending().and(Sort.by("publieeLe").descending()));
        if (c.vide()) {
            return new PageDto<>(List.of(), pageable.getPageNumber(), TAILLE_PAGE, 0, 0);
        }
        Set<Long> cats = c.categories().isEmpty() ? Set.of(-1L) : c.categories();
        Page<Annonce> resultat = annonces.fil(StatutAnnonce.OUVERTES, LocalDate.now(clock), c.activites(), c.pays(),
                c.poidsMaxKg(), c.placesMax(), filtres.activite(), filtres.dateMax(), filtres.distanceMax(), cats, pageable);
        Map<Long, StatutOffre> miennes = new HashMap<>();
        if (!resultat.isEmpty()) {
            for (Object[] l : offres.statutsPour(utilisateurId, resultat.getContent().stream().map(Annonce::getId).toList())) {
                miennes.put((Long) l[0], (StatutOffre) l[1]);
            }
        }
        return page(resultat, a -> AnnonceDto.pourTransporteur(a, miennes.get(a.getId()), null));
    }

    /**
     * Détail pour un transporteur : annonce ouverte et compatible, ou annonce sur laquelle il a fait une offre
     * (il y voit alors son offre et, si elle est acceptée, les coordonnées du client).
     */
    @Transactional(readOnly = true)
    public AnnonceDto detailTransporteur(Long id, Long utilisateurId) {
        Annonce a = annonces.findWithDetailsById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ANNONCE_INDISPONIBLE", "Annonce introuvable ou plus disponible"));
        var offre = offres.findByAnnonceIdAndTransporteurId(id, utilisateurId).orElse(null);
        if (offre == null) {
            if (!a.getStatut().estOuverte() || !Compatibilite.compatible(a, compatibilite.de(utilisateurId))) {
                throw new ApiException(HttpStatus.NOT_FOUND, "ANNONCE_INDISPONIBLE", "Annonce introuvable ou plus disponible");
            }
            return AnnonceDto.pourTransporteur(a);
        }
        return AnnonceDto.pourTransporteur(a, offre.getStatut(), offreService.contactClient(offre));
    }

    // ---------- Administration ----------

    @Transactional(readOnly = true)
    public PageDto<AnnonceDto> rechercher(StatutAnnonce statut, Activite activite, int page) {
        Page<Annonce> resultat = annonces.rechercher(statut, activite,
                PageRequest.of(Math.max(page, 0), 30, Sort.by("creeLe").descending()));
        return page(resultat, a -> AnnonceDto.pourAdmin(a, null));
    }

    /** Modération : l'annonce est retirée, le client voit le motif, les transporteurs concernés sont prévenus. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public AnnonceDto retirer(Long id, String motif) {
        annonces.verrouiller(id);
        Annonce a = annonces.findWithDetailsById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ANNONCE_INTROUVABLE", "Annonce introuvable"));
        if (!a.getStatut().annulable()) {
            throw new ApiException(HttpStatus.CONFLICT, "RETRAIT_IMPOSSIBLE", "Cette annonce ne peut plus être retirée");
        }
        a.setStatut(StatutAnnonce.ANNULEE);
        a.setAnnuleeLe(Instant.now(clock));
        a.setMotifModeration(motif.trim());
        offreService.surAnnulationAnnonce(a);
        notifications.notifier(a.getClient().getId(), TypeNotification.ANNONCE_RETIREE,
                Map.of("annonce", a.getId().toString(), "activite", a.getActivite().name(), "motif", motif.trim()),
                "/client/annonces/" + a.getId());
        return AnnonceDto.pourAdmin(a, null);
    }

    // ---------- Tâches planifiées ----------

    /** Toutes les heures : les annonces dont la date est passée sans confirmation expirent. */
    @Scheduled(cron = "0 5 * * * *")
    public void expirerAnnonces() {
        List<Annonce> expirees = annonces.findByStatutInAndDateTransportBefore(StatutAnnonce.OUVERTES, LocalDate.now(clock));
        for (Annonce a : expirees) {
            a.setStatut(StatutAnnonce.EXPIREE);
            offreService.surExpirationAnnonce(a);
            notifications.notifier(a.getClient().getId(), TypeNotification.ANNONCE_EXPIREE,
                    Map.of("annonce", a.getId().toString(), "activite", a.getActivite().name()),
                    "/client/annonces/" + a.getId());
        }
        if (!expirees.isEmpty()) {
            log.info("{} annonce(s) expirée(s)", expirees.size());
        }
    }

    // ---------- Outils ----------

    private Lieu lieu(LieuRequest l) {
        Pays pays = paysRepository.findByCodeAndActifTrue(l.pays().toUpperCase())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "PAYS_INVALIDE",
                        "Transigo n'est pas encore disponible dans ce pays"));
        return new Lieu(l.adresse().trim(), pays.getCode(),
                BigDecimal.valueOf(l.lat()).setScale(6, RoundingMode.HALF_UP),
                BigDecimal.valueOf(l.lng()).setScale(6, RoundingMode.HALF_UP));
    }

    private List<CategorieVehicule> categoriesSouhaitees(List<Long> ids, Activite activite) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        List<CategorieVehicule> trouvees = categories.findAllById(Set.copyOf(ids)).stream()
                .filter(CategorieVehicule::isActif)
                .filter(c -> c.getActivite() == activite)
                .toList();
        if (trouvees.size() != Set.copyOf(ids).size()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CATEGORIE_INVALIDE",
                    "Un type de véhicule choisi ne correspond pas au service");
        }
        return trouvees;
    }

    private Annonce possedee(Long id, Long clientId) {
        return annonces.findWithDetailsById(id)
                .filter(a -> a.getClient().getId().equals(clientId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ANNONCE_INTROUVABLE", "Annonce introuvable"));
    }

    private static PageDto<AnnonceDto> page(Page<Annonce> p, Function<Annonce, AnnonceDto> f) {
        return new PageDto<>(p.getContent().stream().map(f).toList(), p.getNumber(), p.getSize(),
                p.getTotalElements(), p.getTotalPages());
    }
}
