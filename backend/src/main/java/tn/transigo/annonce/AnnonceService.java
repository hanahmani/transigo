package tn.transigo.annonce;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.annonce.dto.AnnonceDtos.AnnonceDto;
import tn.transigo.annonce.dto.AnnonceDtos.AnnonceRequest;
import tn.transigo.annonce.dto.AnnonceDtos.FilInfoDto;
import tn.transigo.annonce.dto.AnnonceDtos.LieuRequest;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.flotte.Conformite;
import tn.transigo.flotte.Vehicule;
import tn.transigo.flotte.VehiculeRepository;
import tn.transigo.referentiel.Activite;
import tn.transigo.referentiel.CategorieVehicule;
import tn.transigo.referentiel.CategorieVehiculeRepository;
import tn.transigo.referentiel.Pays;
import tn.transigo.referentiel.PaysRepository;
import tn.transigo.transporteur.DossierDtos.PageDto;
import tn.transigo.transporteur.ProfilTransporteur;
import tn.transigo.transporteur.ProfilTransporteurRepository;
import tn.transigo.utilisateur.UtilisateurRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional
public class AnnonceService {

    private static final Logger log = LoggerFactory.getLogger(AnnonceService.class);
    private static final int TAILLE_PAGE = 20;

    /** Onglets de « Mes annonces ». */
    public enum Onglet {
        OUVERTES(EnumSet.of(StatutAnnonce.PUBLIEE, StatutAnnonce.OFFRES_RECUES)),
        CONFIRMEES(EnumSet.of(StatutAnnonce.CONFIRMEE, StatutAnnonce.EN_COURS)),
        TERMINEES(EnumSet.of(StatutAnnonce.LIVREE, StatutAnnonce.CLOTUREE)),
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
    private final ProfilTransporteurRepository profils;
    private final VehiculeRepository vehicules;
    private final Clock clock;

    public AnnonceService(AnnonceRepository annonces, UtilisateurRepository utilisateurs, PaysRepository paysRepository,
                          CategorieVehiculeRepository categories, ProfilTransporteurRepository profils,
                          VehiculeRepository vehicules, Clock clock) {
        this.annonces = annonces;
        this.utilisateurs = utilisateurs;
        this.paysRepository = paysRepository;
        this.categories = categories;
        this.profils = profils;
        this.vehicules = vehicules;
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
        a.setCategorie(categorie(req.categorieId(), req.activite()));
        a.setPoidsKg(details.marchandise() != null ? details.marchandise().poidsKg() : null);
        a.setNbPlaces(details.bus() != null ? details.bus().nbPlaces() : null);
        a.setDetails(details);
        a.setCommentaire(req.commentaire() == null || req.commentaire().isBlank() ? null : req.commentaire().trim());
        a.setStatut(StatutAnnonce.PUBLIEE);
        a.setPublieeLe(Instant.now(clock));
        return AnnonceDto.pourClient(annonces.save(a));
    }

    @Transactional(readOnly = true)
    public PageDto<AnnonceDto> mesAnnonces(Long clientId, Onglet onglet, int page) {
        Sort tri = onglet == Onglet.OUVERTES || onglet == Onglet.CONFIRMEES
                ? Sort.by("dateTransport").ascending().and(Sort.by("id"))
                : Sort.by("dateTransport").descending().and(Sort.by("id").descending());
        Page<Annonce> resultat = annonces.findByClientIdAndStatutIn(clientId, onglet.statuts,
                PageRequest.of(Math.max(page, 0), TAILLE_PAGE, tri));
        return page(resultat, AnnonceDto::pourClient);
    }

    @Transactional(readOnly = true)
    public AnnonceDto detailClient(Long id, Long clientId) {
        return AnnonceDto.pourClient(possedee(id, clientId));
    }

    public AnnonceDto annuler(Long id, Long clientId) {
        Annonce a = possedee(id, clientId);
        if (!a.getStatut().annulable()) {
            throw new ApiException(HttpStatus.CONFLICT, "ANNULATION_IMPOSSIBLE", "Cette annonce ne peut plus être annulée");
        }
        a.setStatut(StatutAnnonce.ANNULEE);
        a.setAnnuleeLe(Instant.now(clock));
        // Étape « Offres » : les offres envoyées sur cette annonce seront refusées automatiquement ici.
        return AnnonceDto.pourClient(a);
    }

    // ---------- Transporteur ----------

    /** Ce qui permet au transporteur de recevoir des annonces : activités couvertes par un véhicule utilisable. */
    @Transactional(readOnly = true)
    public FilInfoDto infoFil(Long utilisateurId) {
        Capacites c = capacites(utilisateurId);
        return new FilInfoDto(true, !c.activites().isEmpty(), List.copyOf(c.activites()));
    }

    @Transactional(readOnly = true)
    public PageDto<AnnonceDto> fil(Long utilisateurId, FiltresFil filtres, int page) {
        Capacites c = capacites(utilisateurId);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), TAILLE_PAGE,
                Sort.by("dateTransport").ascending().and(Sort.by("publieeLe").descending()));
        if (c.activites().isEmpty() || c.pays().isEmpty()) {
            return new PageDto<>(List.of(), pageable.getPageNumber(), TAILLE_PAGE, 0, 0);
        }
        Page<Annonce> resultat = annonces.fil(StatutAnnonce.OUVERTES, LocalDate.now(clock), c.activites(), c.pays(),
                c.poidsMaxKg(), c.placesMax(), filtres.activite(), filtres.dateMax(), filtres.distanceMax(), pageable);
        return page(resultat, AnnonceDto::pourTransporteur);
    }

    @Transactional(readOnly = true)
    public AnnonceDto detailTransporteur(Long id, Long utilisateurId) {
        Annonce a = annonces.findWithDetailsById(id)
                .filter(x -> x.getStatut().estOuverte())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Annonce introuvable ou plus disponible"));
        Capacites c = capacites(utilisateurId);
        boolean compatible = c.activites().contains(a.getActivite())
                && (c.pays().contains(a.getDepart().getPays()) || c.pays().contains(a.getArrivee().getPays()));
        if (!compatible) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Annonce introuvable ou plus disponible");
        }
        return AnnonceDto.pourTransporteur(a);
    }

    // ---------- Tâches planifiées ----------

    /** Toutes les heures : les annonces dont la date est passée sans confirmation expirent. */
    @Scheduled(cron = "0 5 * * * *")
    public void expirerAnnonces() {
        int n = annonces.expirer(StatutAnnonce.OUVERTES, LocalDate.now(clock));
        if (n > 0) {
            log.info("{} annonce(s) expirée(s)", n);
        }
    }

    // ---------- Outils ----------

    /** Activités, pays et capacités maximales couverts par les véhicules utilisables du transporteur. */
    record Capacites(Set<Activite> activites, Set<String> pays, int poidsMaxKg, int placesMax) {
    }

    private Capacites capacites(Long utilisateurId) {
        ProfilTransporteur profil = profils.findWithDetailsByUtilisateurId(utilisateurId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Profil transporteur introuvable"));
        LocalDate aujourdhui = LocalDate.now(clock);
        List<Vehicule> utilisables = vehicules.findByTransporteurIdAndSupprimeLeIsNullOrderByCreeLeDesc(utilisateurId)
                .stream().filter(v -> Conformite.estUtilisable(v, aujourdhui)).toList();
        Set<Activite> activites = utilisables.stream().map(Vehicule::getActivite)
                .filter(profil.getActivites()::contains)
                .collect(Collectors.toCollection(() -> EnumSet.noneOf(Activite.class)));
        int poidsMaxKg = utilisables.stream()
                .filter(v -> v.getActivite() == Activite.MARCHANDISE && v.getCapaciteTonnes() != null)
                .mapToInt(v -> v.getCapaciteTonnes().multiply(BigDecimal.valueOf(1000)).intValue())
                .max().orElse(0);
        int placesMax = utilisables.stream()
                .filter(v -> v.getActivite() == Activite.BUS && v.getNbPlaces() != null)
                .mapToInt(Vehicule::getNbPlaces).sum();
        Set<String> pays = profil.getPaysDesservis().stream().map(Pays::getCode).collect(Collectors.toSet());
        return new Capacites(activites, pays, poidsMaxKg, placesMax);
    }

    private Lieu lieu(LieuRequest l) {
        Pays pays = paysRepository.findByCodeAndActifTrue(l.pays().toUpperCase())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "PAYS_INVALIDE",
                        "Transigo n'est pas encore disponible dans ce pays"));
        return new Lieu(l.adresse().trim(), pays.getCode(),
                BigDecimal.valueOf(l.lat()).setScale(6, RoundingMode.HALF_UP),
                BigDecimal.valueOf(l.lng()).setScale(6, RoundingMode.HALF_UP));
    }

    private CategorieVehicule categorie(Long id, Activite activite) {
        if (id == null) {
            return null;
        }
        return categories.findById(id)
                .filter(CategorieVehicule::isActif)
                .filter(c -> c.getActivite() == activite)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "CATEGORIE_INVALIDE",
                        "Ce type de véhicule ne correspond pas au service choisi"));
    }

    private Annonce possedee(Long id, Long clientId) {
        return annonces.findWithDetailsById(id)
                .filter(a -> a.getClient().getId().equals(clientId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Annonce introuvable"));
    }

    private static <T> PageDto<T> page(Page<Annonce> p, java.util.function.Function<Annonce, T> f) {
        return new PageDto<>(p.getContent().stream().map(f).toList(), p.getNumber(), p.getSize(),
                p.getTotalElements(), p.getTotalPages());
    }
}
