package tn.transigo.offre;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.annonce.Annonce;
import tn.transigo.annonce.AnnonceRepository;
import tn.transigo.annonce.Compatibilite;
import tn.transigo.annonce.StatutAnnonce;
import tn.transigo.annonce.dto.AnnonceDtos.AnnonceDto;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.flotte.Vehicule;
import tn.transigo.notification.NotificationService;
import tn.transigo.notification.TypeNotification;
import tn.transigo.offre.dto.OffreDtos.*;
import tn.transigo.portefeuille.PortefeuilleService;
import tn.transigo.referentiel.CategorieVehicule;
import tn.transigo.referentiel.Fuseau;
import tn.transigo.referentiel.PaysRepository;
import tn.transigo.transporteur.DossierDtos.PageDto;
import tn.transigo.transporteur.ProfilTransporteurRepository;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Offres : le transporteur propose un prix, une date et un véhicule ; le client compare et en confirme une ;
 * les coordonnées des deux parties sont alors révélées. Suit ensuite la course (en cours, livrée, clôturée).
 *
 * <p>Chaque changement de statut verrouille d'abord l'annonce, puis lit les offres. READ_COMMITTED est nécessaire :
 * avec l'isolation par défaut de MySQL, une transaction qui a attendu le verrou relirait d'anciennes offres.
 */
@Service
@Transactional
public class OffreService {

    /** Écart toléré entre la date demandée et la date proposée par le transporteur. */
    static final int JOURS_TOLERANCE = 7;

    /** Onglets de « Mes offres ». Une course acceptée passe dans AUTRES (« Terminées ») une fois clôturée. */
    public enum Onglet {
        EN_ATTENTE(EnumSet.of(StatutOffre.ENVOYEE)),
        ACCEPTEES(EnumSet.of(StatutOffre.ACCEPTEE)),
        AUTRES(EnumSet.of(StatutOffre.REFUSEE, StatutOffre.RETIREE, StatutOffre.EXPIREE, StatutOffre.ANNULEE));

        final Set<StatutOffre> statuts;

        Onglet(Set<StatutOffre> statuts) {
            this.statuts = statuts;
        }
    }

    private static final Set<StatutAnnonce> REALISEES = EnumSet.of(StatutAnnonce.LIVREE, StatutAnnonce.CLOTUREE);

    private final OffreRepository offres;
    private final AnnonceRepository annonces;
    private final UtilisateurRepository utilisateurs;
    private final ProfilTransporteurRepository profils;
    private final PaysRepository pays;
    private final Compatibilite compatibilite;
    private final PortefeuilleService portefeuille;
    private final NotificationService notifications;
    private final Clock clock;

    public OffreService(OffreRepository offres, AnnonceRepository annonces, UtilisateurRepository utilisateurs,
                        ProfilTransporteurRepository profils, PaysRepository pays, Compatibilite compatibilite,
                        PortefeuilleService portefeuille, NotificationService notifications, Clock clock) {
        this.offres = offres;
        this.annonces = annonces;
        this.utilisateurs = utilisateurs;
        this.profils = profils;
        this.pays = pays;
        this.compatibilite = compatibilite;
        this.portefeuille = portefeuille;
        this.notifications = notifications;
        this.clock = clock;
    }

    // ---------- Transporteur ----------

    /** Envoie une offre, ou modifie / renvoie celle déjà faite sur cette annonce. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public OffreDto envoyer(Long annonceId, OffreRequest req, Long transporteurId) {
        Annonce a = annonces.verrouiller(annonceId)
                .filter(x -> x.getStatut().estOuverte())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ANNONCE_INDISPONIBLE", "Annonce introuvable ou plus disponible"));
        Compatibilite.Capacites c = compatibilite.de(transporteurId);
        if (!Compatibilite.compatible(a, c)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ANNONCE_INCOMPATIBLE",
                    "Aucun de vos véhicules utilisables ne correspond à cette demande");
        }
        Vehicule v = c.vehicules().stream().filter(x -> x.getId().equals(req.vehiculeId())).findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "VEHICULE_INVALIDE",
                        "Choisissez un de vos véhicules disponibles, avec ses documents à jour"));
        ReglesOffre.verifierVehicule(a, v);
        ReglesOffre.verifierDate(req.date(), a.getDateTransport(), LocalDate.now(clock));

        String devise = pays.findById(a.getDepart().getPays()).map(p -> p.getDevise()).orElse("TND");
        BigDecimal prix = req.prix().setScale(2, RoundingMode.HALF_UP);
        if (portefeuille.solde(transporteurId, devise).signum() < 0) {
            throw new ApiException(HttpStatus.PAYMENT_REQUIRED, "SOLDE_NEGATIF",
                    "Votre solde est négatif : rechargez votre portefeuille pour envoyer de nouvelles offres");
        }
        portefeuille.verifierCouverture(transporteurId, prix, devise);

        Offre o = offres.findByAnnonceIdAndTransporteurId(annonceId, transporteurId).orElse(null);
        boolean nouvelle = o == null || o.getStatut() != StatutOffre.ENVOYEE;
        if (o != null && o.getStatut() != StatutOffre.ENVOYEE && o.getStatut() != StatutOffre.RETIREE) {
            throw new ApiException(HttpStatus.CONFLICT, "OFFRE_CLOSE", "Votre offre sur cette annonce ne peut plus être modifiée");
        }
        if (o == null) {
            o = new Offre();
            o.setAnnonce(a);
            o.setTransporteur(utilisateurs.getReferenceById(transporteurId));
        }
        o.setVehicule(v);
        o.setPrix(prix);
        o.setDevise(devise);
        o.setDateProposee(req.date());
        o.setHeureProposee(req.heure());
        o.setMessage(req.message() == null || req.message().isBlank() ? null : req.message().trim());
        o.setStatut(StatutOffre.ENVOYEE);
        o.setModifieeLe(Instant.now(clock));
        o = offres.save(o);

        if (a.getStatut() == StatutAnnonce.PUBLIEE) {
            a.setStatut(StatutAnnonce.OFFRES_RECUES);
        }
        if (nouvelle) {
            notifications.notifier(a.getClient().getId(), TypeNotification.OFFRE_RECUE,
                    Map.of("annonce", a.getId().toString(), "activite", a.getActivite().name(),
                            "prix", prix.toPlainString(), "devise", devise),
                    "/client/annonces/" + a.getId());
        }
        return versDto(o, false);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void retirer(Long offreId, Long transporteurId) {
        verrouillerAnnonce(offreId);
        Offre o = offreDuTransporteur(offreId, transporteurId);
        if (o.getStatut() != StatutOffre.ENVOYEE) {
            throw new ApiException(HttpStatus.CONFLICT, "OFFRE_CLOSE", "Cette offre ne peut plus être retirée");
        }
        o.setStatut(StatutOffre.RETIREE);
        o.setModifieeLe(Instant.now(clock));
        Annonce a = o.getAnnonce();
        if (a.getStatut() == StatutAnnonce.OFFRES_RECUES && offres.countByAnnonceIdAndStatut(a.getId(), StatutOffre.ENVOYEE) == 0) {
            a.setStatut(StatutAnnonce.PUBLIEE);
        }
    }

    @Transactional(readOnly = true)
    public PageDto<MonOffreDto> mesOffres(Long transporteurId, Onglet onglet, int page) {
        PageRequest demande = PageRequest.of(Math.max(page, 0), 20, Sort.by("modifieeLe").descending());
        Page<Offre> p = switch (onglet) {
            case EN_ATTENTE -> offres.findByTransporteurIdAndStatutIn(transporteurId, onglet.statuts, demande);
            case ACCEPTEES -> offres.coursesNonCloturees(transporteurId, demande);
            case AUTRES -> offres.terminees(transporteurId, onglet.statuts, demande);
        };
        return new PageDto<>(p.getContent().stream().map(o -> new MonOffreDto(
                versDto(o, true),
                AnnonceDto.pourTransporteur(o.getAnnonce(), o.getStatut(), contactClient(o)))).toList(),
                p.getNumber(), p.getSize(), p.getTotalElements(), p.getTotalPages());
    }

    /** Jours où un véhicule a déjà une course confirmée : sert à avertir, jamais à bloquer une nouvelle offre. */
    @Transactional(readOnly = true)
    public List<OccupationDto> occupations(Long transporteurId) {
        return offres.occupations(transporteurId).stream()
                .map(l -> new OccupationDto((Long) l[0], (LocalDate) l[1], (Long) l[2])).toList();
    }

    /** Offre du transporteur sur une annonce (pour la page de détail), avec le contact du client si elle est acceptée. */
    @Transactional(readOnly = true)
    public OffreDto monOffre(Long annonceId, Long transporteurId) {
        return offres.findByAnnonceIdAndTransporteurId(annonceId, transporteurId).map(o -> versDto(o, true)).orElse(null);
    }

    public ContactDto contactClient(Offre o) {
        if (o.getStatut() != StatutOffre.ACCEPTEE) {
            return null;
        }
        Utilisateur c = o.getAnnonce().getClient();
        return new ContactDto(c.getPrenom() + " " + c.getNom(), c.getTelephone(), null);
    }

    /** Le transporteur retenu commence la course. Avant la date convenue, il doit confirmer le départ anticipé. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void demarrer(Long offreId, Long transporteurId, boolean departAnticipeConfirme) {
        verrouillerAnnonce(offreId);
        Offre o = offreDuTransporteur(offreId, transporteurId);
        Annonce a = o.getAnnonce();
        if (o.getStatut() != StatutOffre.ACCEPTEE || a.getStatut() != StatutAnnonce.CONFIRMEE) {
            throw new ApiException(HttpStatus.CONFLICT, "COURSE_NON_DEMARRABLE", "Cette course ne peut pas être démarrée");
        }
        ReglesOffre.verifierDemarrage(o.getDateProposee(), aujourdhuiAuDepart(a), departAnticipeConfirme);
        a.setStatut(StatutAnnonce.EN_COURS);
        a.setDemarreeLe(Instant.now(clock));
        notifierClient(a, TypeNotification.COURSE_DEMARREE);
    }

    /** Le transporteur retenu signale la livraison (ou la fin du trajet) d'une course commencée. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void livrer(Long offreId, Long transporteurId) {
        verrouillerAnnonce(offreId);
        Offre o = offreDuTransporteur(offreId, transporteurId);
        Annonce a = o.getAnnonce();
        if (o.getStatut() != StatutOffre.ACCEPTEE || a.getStatut() != StatutAnnonce.EN_COURS) {
            throw new ApiException(HttpStatus.CONFLICT, "COURSE_PAS_EN_COURS", "Cette course n'est pas en cours");
        }
        a.setStatut(StatutAnnonce.LIVREE);
        a.setLivreeLe(Instant.now(clock));
        notifierClient(a, TypeNotification.COURSE_LIVREE);
    }

    // ---------- Client ----------

    /** Offres reçues sur une annonce du client, de la moins chère à la plus chère. */
    @Transactional(readOnly = true)
    public List<OffreDto> offresDeLAnnonce(Long annonceId, Long clientId) {
        annonceDuClient(annonceId, clientId);
        return offres.findByAnnonceIdAndStatutInOrderByPrixAsc(annonceId, EnumSet.of(StatutOffre.ENVOYEE, StatutOffre.ACCEPTEE))
                .stream().map(o -> versDto(o, false)).toList();
    }

    /** Le client choisit une offre : les autres sont refusées, la commission est débitée, les contacts sont révélés. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public OffreDto accepter(Long offreId, Long clientId) {
        verrouillerAnnonce(offreId);
        Offre o = offres.findWithDetailsById(offreId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "OFFRE_INTROUVABLE", "Offre introuvable"));
        Annonce a = o.getAnnonce();
        if (!a.getClient().getId().equals(clientId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "OFFRE_INTROUVABLE", "Offre introuvable");
        }
        if (o.getStatut() != StatutOffre.ENVOYEE || !a.getStatut().estOuverte()) {
            throw new ApiException(HttpStatus.CONFLICT, "OFFRE_INDISPONIBLE", "Cette offre ne peut plus être acceptée");
        }
        Instant maintenant = Instant.now(clock);
        o.setStatut(StatutOffre.ACCEPTEE);
        o.setReponduLe(maintenant);
        o.setCommission(portefeuille.debiterCommission(o.getTransporteur().getId(), o.getPrix(), o.getDevise(), o.getId()));
        a.setStatut(StatutAnnonce.CONFIRMEE);

        Map<String, String> donnees = Map.of("annonce", a.getId().toString(), "activite", a.getActivite().name());
        notifications.notifier(o.getTransporteur().getId(), TypeNotification.OFFRE_ACCEPTEE, donnees,
                "/transporteur/demandes/" + a.getId());
        for (Offre autre : offres.findByAnnonceIdAndStatut(a.getId(), StatutOffre.ENVOYEE)) {
            autre.setStatut(StatutOffre.REFUSEE);
            autre.setReponduLe(maintenant);
            notifications.notifier(autre.getTransporteur().getId(), TypeNotification.OFFRE_REFUSEE, donnees,
                    "/transporteur/offres?onglet=AUTRES");
        }
        return versDto(o, false);
    }

    /** Le client confirme que le transport s'est bien passé. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void cloturer(Long annonceId, Long clientId) {
        annonces.verrouiller(annonceId);
        Annonce a = annonceDuClient(annonceId, clientId);
        if (a.getStatut() != StatutAnnonce.LIVREE) {
            throw new ApiException(HttpStatus.CONFLICT, "COURSE_PAS_LIVREE", "Cette course n'est pas encore livrée");
        }
        a.setStatut(StatutAnnonce.CLOTUREE);
    }

    /** Transporteur retenu, avec son téléphone, une fois l'offre acceptée (vue client). */
    @Transactional(readOnly = true)
    public ContactDto transporteurRetenu(Long annonceId) {
        return offres.findFirstByAnnonceIdAndStatutIn(annonceId, EnumSet.of(StatutOffre.ACCEPTEE))
                .map(this::contactTransporteur)
                .orElse(null);
    }

    // ---------- Événements sur l'annonce ----------

    /** Annulation par le client ou retrait par l'admin : offres en attente refusées, course acceptée annulée et remboursée. */
    public void surAnnulationAnnonce(Annonce a) {
        Instant maintenant = Instant.now(clock);
        Map<String, String> donnees = Map.of("annonce", a.getId().toString(), "activite", a.getActivite().name());
        for (Offre o : offres.findByAnnonceIdAndStatut(a.getId(), StatutOffre.ENVOYEE)) {
            o.setStatut(StatutOffre.REFUSEE);
            o.setReponduLe(maintenant);
            notifications.notifier(o.getTransporteur().getId(), TypeNotification.OFFRE_REFUSEE, donnees,
                    "/transporteur/offres?onglet=AUTRES");
        }
        for (Offre o : offres.findByAnnonceIdAndStatut(a.getId(), StatutOffre.ACCEPTEE)) {
            o.setStatut(StatutOffre.ANNULEE);
            portefeuille.rembourserCommission(o.getTransporteur().getId(), o.getCommission(), o.getDevise(), o.getId());
            notifications.notifier(o.getTransporteur().getId(), TypeNotification.COURSE_ANNULEE, donnees,
                    "/transporteur/offres?onglet=AUTRES");
        }
    }

    public void surExpirationAnnonce(Annonce a) {
        for (Offre o : offres.findByAnnonceIdAndStatut(a.getId(), StatutOffre.ENVOYEE)) {
            o.setStatut(StatutOffre.EXPIREE);
        }
    }

    // ---------- Outils ----------

    private OffreDto versDto(Offre o, boolean vueTransporteur) {
        boolean acceptee = o.getStatut() == StatutOffre.ACCEPTEE;
        ContactDto contact = vueTransporteur ? contactClient(o) : acceptee ? contactTransporteur(o) : null;
        Annonce a = o.getAnnonce();
        boolean departAnticipe = vueTransporteur && acceptee && a.getStatut() == StatutAnnonce.CONFIRMEE
                && aujourdhuiAuDepart(a).isBefore(o.getDateProposee());
        return OffreDto.from(o, publicDe(o.getTransporteur(), acceptee), contact, vueTransporteur, departAnticipe);
    }

    /** Coordonnées complètes du transporteur, réservées au client qui a confirmé son offre. */
    private ContactDto contactTransporteur(Offre o) {
        return new ContactDto(publicDe(o.getTransporteur(), true).nom(), o.getTransporteur().getTelephone(),
                o.getVehicule().getImmatriculation());
    }

    private TransporteurPublicDto publicDe(Utilisateur u, boolean nomComplet) {
        return TransporteurPublicDto.from(u, profils.findById(u.getId()).orElse(null),
                offres.coursesRealisees(u.getId(), REALISEES), nomComplet);
    }

    /** Date du jour au lieu de départ. */
    private LocalDate aujourdhuiAuDepart(Annonce a) {
        return Fuseau.aujourdhui(clock, a.getDepart().getPays());
    }

    private void verrouillerAnnonce(Long offreId) {
        offres.annonceDe(offreId).ifPresent(annonces::verrouiller);
    }

    private Offre offreDuTransporteur(Long offreId, Long transporteurId) {
        return offres.findWithDetailsById(offreId)
                .filter(o -> o.getTransporteur().getId().equals(transporteurId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "OFFRE_INTROUVABLE", "Offre introuvable"));
    }

    private Annonce annonceDuClient(Long annonceId, Long clientId) {
        return annonces.findWithDetailsById(annonceId)
                .filter(a -> a.getClient().getId().equals(clientId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ANNONCE_INTROUVABLE", "Annonce introuvable"));
    }

    private void notifierClient(Annonce a, TypeNotification type) {
        notifications.notifier(a.getClient().getId(), type,
                Map.of("annonce", a.getId().toString(), "activite", a.getActivite().name()),
                "/client/annonces/" + a.getId());
    }

    /** Sert aussi à vérifier qu'un véhicule convient à un type souhaité. */
    static boolean categorieAcceptee(Annonce a, CategorieVehicule c) {
        return a.getCategories().isEmpty() || a.getCategories().stream().anyMatch(x -> x.getId().equals(c.getId()));
    }

}
