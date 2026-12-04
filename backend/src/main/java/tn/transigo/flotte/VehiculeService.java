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
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/** Gestion de la flotte par le transporteur connecté : il ne voit et ne modifie que ses propres véhicules. */
@Service
@Transactional
public class VehiculeService {

    private final VehiculeRepository vehiculeRepository;
    private final DocumentVehiculeRepository documentRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final TypeVehiculeService typeVehiculeService;
    private final StockageService stockage;

    public VehiculeService(VehiculeRepository vehiculeRepository, DocumentVehiculeRepository documentRepository,
                           UtilisateurRepository utilisateurRepository, TypeVehiculeService typeVehiculeService,
                           StockageService stockage) {
        this.vehiculeRepository = vehiculeRepository;
        this.documentRepository = documentRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.typeVehiculeService = typeVehiculeService;
        this.stockage = stockage;
    }

    @Transactional(readOnly = true)
    public List<VehiculeDto> lister(Long utilisateurId) {
        return vehiculeRepository.findByTransporteurIdOrderByCreeLeDesc(transporteur(utilisateurId).getId())
                .stream().map(VehiculeDto::from).toList();
    }

    @Transactional(readOnly = true)
    public VehiculeDto detail(Long id, Long utilisateurId) {
        return VehiculeDto.from(possede(id, utilisateurId));
    }

    public VehiculeDto creer(VehiculeRequest req, Long utilisateurId) {
        String immatriculation = normaliser(req.immatriculation());
        if (vehiculeRepository.existsByImmatriculation(immatriculation)) {
            throw new ApiException(HttpStatus.CONFLICT, "Un véhicule avec cette immatriculation existe déjà");
        }
        Vehicule v = new Vehicule();
        v.setTransporteur(transporteur(utilisateurId));
        remplir(v, req, immatriculation);
        return VehiculeDto.from(vehiculeRepository.save(v));
    }

    public VehiculeDto modifier(Long id, VehiculeRequest req, Long utilisateurId) {
        Vehicule v = possede(id, utilisateurId);
        String immatriculation = normaliser(req.immatriculation());
        if (vehiculeRepository.existsByImmatriculationAndIdNot(immatriculation, id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Un véhicule avec cette immatriculation existe déjà");
        }
        remplir(v, req, immatriculation);
        return VehiculeDto.from(v);
    }

    public VehiculeDto changerDisponibilite(Long id, boolean disponible, Long utilisateurId) {
        Vehicule v = possede(id, utilisateurId);
        v.setDisponible(disponible);
        return VehiculeDto.from(v);
    }

    public void supprimer(Long id, Long utilisateurId) {
        // À l'étape 5 : interdire la suppression d'un véhicule lié à une réservation en cours
        Vehicule v = possede(id, utilisateurId);
        List<String> fichiers = v.getDocuments().stream().map(DocumentVehicule::getCheminFichier).toList();
        vehiculeRepository.delete(v);
        vehiculeRepository.flush();
        fichiers.forEach(stockage::supprimer);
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

    private void remplir(Vehicule v, VehiculeRequest req, String immatriculation) {
        v.setType(typeVehiculeService.typeActif(req.typeVehiculeId()));
        v.setImmatriculation(immatriculation);
        v.setMarque(vide(req.marque()));
        v.setModele(vide(req.modele()));
        v.setAnnee(req.annee());
        v.setCapaciteTonnes(req.capaciteTonnes());
        v.setVolumeM3(req.volumeM3());
    }

    /** Renvoie 404 (et non 403) si le véhicule appartient à un autre transporteur : on ne révèle pas son existence. */
    private Vehicule possede(Long id, Long utilisateurId) {
        return vehiculeRepository.findWithDetailsById(id)
                .filter(v -> v.getTransporteur().getId().equals(utilisateurId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Véhicule introuvable"));
    }

    private Utilisateur transporteur(Long utilisateurId) {
        return utilisateurRepository.findById(utilisateurId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
    }

    /** "123 tu 4567" et "123  TU 4567" deviennent "123 TU 4567". */
    static String normaliser(String immatriculation) {
        return immatriculation.trim().replaceAll("\\s+", " ").toUpperCase();
    }

    private static String vide(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
