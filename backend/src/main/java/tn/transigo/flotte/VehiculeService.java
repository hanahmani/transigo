package tn.transigo.flotte;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.flotte.document.DocumentVehicule;
import tn.transigo.flotte.document.DocumentVehiculeRepository;
import tn.transigo.flotte.document.StatutDocument;
import tn.transigo.flotte.document.TypeDocument;
import tn.transigo.flotte.dto.FlotteDtos.DocumentDto;
import tn.transigo.flotte.dto.FlotteDtos.VehiculeDto;
import tn.transigo.flotte.dto.FlotteDtos.VehiculeRequest;
import tn.transigo.commun.stockage.StockageService;
import tn.transigo.commun.stockage.StockageService.FichierStocke;
import tn.transigo.commun.web.Immatriculation;
import tn.transigo.referentiel.Activite;
import tn.transigo.referentiel.CategorieVehicule;
import tn.transigo.referentiel.CategorieVehiculeRepository;
import tn.transigo.referentiel.Pays;
import tn.transigo.referentiel.PaysRepository;
import tn.transigo.transporteur.ProfilTransporteur;
import tn.transigo.transporteur.ProfilTransporteurRepository;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;

import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/** Gestion de la flotte par le transporteur connecté : il ne voit et ne modifie que ses propres véhicules. */
@Service
@Transactional
public class VehiculeService {

    private final VehiculeRepository vehiculeRepository;
    private final DocumentVehiculeRepository documentRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final CategorieVehiculeRepository categorieRepository;
    private final PaysRepository paysRepository;
    private final ProfilTransporteurRepository profilRepository;
    private final StockageService stockage;

    public VehiculeService(VehiculeRepository vehiculeRepository, DocumentVehiculeRepository documentRepository,
                           UtilisateurRepository utilisateurRepository, CategorieVehiculeRepository categorieRepository,
                           PaysRepository paysRepository, ProfilTransporteurRepository profilRepository,
                           StockageService stockage) {
        this.vehiculeRepository = vehiculeRepository;
        this.documentRepository = documentRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.categorieRepository = categorieRepository;
        this.paysRepository = paysRepository;
        this.profilRepository = profilRepository;
        this.stockage = stockage;
    }

    @Transactional(readOnly = true)
    public List<VehiculeDto> lister(Long utilisateurId) {
        return vehiculeRepository.findByTransporteurIdAndSupprimeLeIsNullOrderByCreeLeDesc(transporteur(utilisateurId).getId())
                .stream().map(VehiculeDto::from).toList();
    }

    @Transactional(readOnly = true)
    public VehiculeDto detail(Long id, Long utilisateurId) {
        return VehiculeDto.from(possede(id, utilisateurId));
    }

    public VehiculeDto creer(VehiculeRequest req, Long utilisateurId) {
        Vehicule v = new Vehicule();
        v.setTransporteur(transporteur(utilisateurId));
        remplir(v, req, utilisateurId);
        return VehiculeDto.from(vehiculeRepository.save(v));
    }

    public VehiculeDto modifier(Long id, VehiculeRequest req, Long utilisateurId) {
        Vehicule v = possede(id, utilisateurId);
        remplir(v, req, utilisateurId);
        return VehiculeDto.from(v);
    }

    public VehiculeDto changerDisponibilite(Long id, boolean disponible, Long utilisateurId) {
        Vehicule v = possede(id, utilisateurId);
        v.setDisponible(disponible);
        return VehiculeDto.from(v);
    }

    /**
     * Suppression réversible : le véhicule disparaît de la flotte mais reste dans l'historique
     * (et ses documents restent consultables par l'administrateur).
     * À l'étape des offres : interdire la suppression d'un véhicule engagé dans une course en cours.
     */
    public void supprimer(Long id, Long utilisateurId) {
        Vehicule v = possede(id, utilisateurId);
        v.setSupprimeLe(Instant.now());
        v.setDisponible(false);
    }

    /** Ajoute un document ; s'il existe déjà un document du même type, il est remplacé. */
    public DocumentDto ajouterDocument(Long vehiculeId, TypeDocument type, LocalDate dateExpiration,
                                       MultipartFile fichier, Long utilisateurId) {
        Vehicule v = possede(vehiculeId, utilisateurId);
        LocalDate aujourdhui = LocalDate.now();

        if (type.isExpirationObligatoire() && dateExpiration == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "La date d'expiration est obligatoire pour ce document");
        }
        if (dateExpiration != null && dateExpiration.isBefore(aujourdhui)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Ce document est déjà expiré");
        }

        // 1. On enregistre le nouveau fichier d'abord : en cas d'échec, rien n'est modifié
        FichierStocke stocke = stockage.enregistrer(fichier, "vehicules/" + v.getId());

        // 2. On retire l'ancien document du même type (flush obligatoire : contrainte unique véhicule + type)
        Optional<DocumentVehicule> ancien = v.getDocuments().stream().filter(d -> d.getType() == type).findFirst();
        ancien.ifPresent(d -> {
            v.getDocuments().remove(d);
            vehiculeRepository.flush();
        });

        // 3. Le nouveau document repart en vérification par l'administrateur
        DocumentVehicule doc = new DocumentVehicule();
        doc.setVehicule(v);
        doc.setType(type);
        doc.setDateExpiration(type.isExpirationObligatoire() ? dateExpiration : null);
        doc.setNomFichier(stocke.nomOriginal());
        doc.setCheminFichier(stocke.chemin());
        doc.setContentType(stocke.contentType());
        doc.setTaille(stocke.taille());
        doc.setStatut(StatutDocument.EN_ATTENTE);
        documentRepository.save(doc);
        v.getDocuments().add(doc);

        ancien.ifPresent(d -> stockage.supprimer(d.getCheminFichier()));
        return DocumentDto.from(doc, aujourdhui);
    }

    public void supprimerDocument(Long vehiculeId, Long documentId, Long utilisateurId) {
        Vehicule v = possede(vehiculeId, utilisateurId);
        DocumentVehicule doc = v.getDocuments().stream()
                .filter(d -> d.getId().equals(documentId))
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Document introuvable"));
        v.getDocuments().remove(doc);
        vehiculeRepository.flush();
        stockage.supprimer(doc.getCheminFichier());
    }

    // ---------- Méthodes internes ----------

    /** Contrôle la demande selon l'activité de la catégorie, puis met à jour le véhicule. */
    private void remplir(Vehicule v, VehiculeRequest req, Long utilisateurId) {
        CategorieVehicule categorie = categorieRepository.findById(req.categorieId())
                .filter(CategorieVehicule::isActif)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Catégorie de véhicule invalide"));
        Activite activite = categorie.getActivite();

        ProfilTransporteur profil = profilRepository.findWithDetailsByUtilisateurId(utilisateurId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Profil transporteur introuvable"));
        if (!profil.getActivites().contains(activite)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "ACTIVITE_NON_DECLAREE",
                    "Ce véhicule correspond à une activité que vous n'avez pas déclarée dans votre profil");
        }

        Pays pays = paysRepository.findByCodeAndActifTrue(req.pays().toUpperCase())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "PAYS_INVALIDE", "Pays non pris en charge"));
        String immatriculation = Immatriculation.normaliser(req.immatriculation(), pays.getCode());
        boolean doublon = v.getId() == null
                ? vehiculeRepository.existsByPaysCodeAndImmatriculationAndSupprimeLeIsNull(pays.getCode(), immatriculation)
                : vehiculeRepository.existsByPaysCodeAndImmatriculationAndSupprimeLeIsNullAndIdNot(
                        pays.getCode(), immatriculation, v.getId());
        if (doublon) {
            throw new ApiException(HttpStatus.CONFLICT, "IMMATRICULATION_UTILISEE",
                    "Un véhicule avec cette immatriculation est déjà enregistré sur Transigo");
        }

        ReglesVehicule.verifierCapacite(activite, req.capaciteTonnes(), req.volumeM3(), req.nbPlaces());
        Set<Equipement> equipements = req.equipements() == null || req.equipements().isEmpty()
                ? EnumSet.noneOf(Equipement.class) : EnumSet.copyOf(req.equipements());
        ReglesVehicule.verifierEquipements(activite, equipements);

        v.setCategorie(categorie);
        v.setPaysCode(pays.getCode());
        v.setImmatriculation(immatriculation);
        v.setMarque(vide(req.marque()));
        v.setModele(vide(req.modele()));
        v.setAnnee(req.annee());
        // On ne garde que les capacités qui ont un sens pour l'activité
        v.setCapaciteTonnes(activite == Activite.BUS ? null : req.capaciteTonnes());
        v.setVolumeM3(activite == Activite.BUS || activite == Activite.REMORQUAGE ? null : req.volumeM3());
        v.setNbPlaces(activite == Activite.BUS ? req.nbPlaces() : null);
        v.getEquipements().clear();
        v.getEquipements().addAll(equipements);
    }

    /** Renvoie 404 (et non 403) si le véhicule appartient à un autre transporteur : on ne révèle pas son existence. */
    private Vehicule possede(Long id, Long utilisateurId) {
        return vehiculeRepository.findWithDetailsByIdAndSupprimeLeIsNull(id)
                .filter(v -> v.getTransporteur().getId().equals(utilisateurId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Véhicule introuvable"));
    }

    private Utilisateur transporteur(Long utilisateurId) {
        return utilisateurRepository.findById(utilisateurId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
    }

    private static String vide(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
