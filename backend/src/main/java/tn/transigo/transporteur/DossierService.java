package tn.transigo.transporteur;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.commun.stockage.StockageService;
import tn.transigo.commun.stockage.StockageService.FichierStocke;
import tn.transigo.flotte.ReglesVehicule;
import tn.transigo.flotte.Vehicule;
import tn.transigo.flotte.VehiculeRepository;
import tn.transigo.transporteur.DossierDtos.DocumentDto;
import tn.transigo.transporteur.DossierDtos.DocumentRequisDto;
import tn.transigo.transporteur.DossierDtos.DossierDto;
import tn.transigo.transporteur.DossierDtos.ProfilDto;
import tn.transigo.transporteur.document.DocumentTransporteur;
import tn.transigo.transporteur.document.DocumentTransporteurRepository;
import tn.transigo.transporteur.document.StatutDocument;
import tn.transigo.transporteur.document.TypeDocumentTransporteur;
import tn.transigo.utilisateur.StatutCompte;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.dto.UtilisateurDto;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/** Dossier du transporteur : profil et documents à fournir pour la validation par l'administrateur. */
@Service
@Transactional
public class DossierService {

    private final ProfilTransporteurRepository profils;
    private final DocumentTransporteurRepository documents;
    private final VehiculeRepository vehicules;
    private final StockageService stockage;

    public DossierService(ProfilTransporteurRepository profils, DocumentTransporteurRepository documents,
                          VehiculeRepository vehicules, StockageService stockage) {
        this.profils = profils;
        this.documents = documents;
        this.vehicules = vehicules;
        this.stockage = stockage;
    }

    @Transactional(readOnly = true)
    public DossierDto dossier(Long utilisateurId) {
        ProfilTransporteur p = profil(utilisateurId);
        List<DocumentTransporteur> docs = documents.findByUtilisateurIdOrderByTypeAsc(utilisateurId);
        boolean vehicule = vehiculePret(utilisateurId).isPresent();
        return new DossierDto(UtilisateurDto.from(p.getUtilisateur()), ProfilDto.from(p),
                docs.stream().map(DocumentDto::from).toList(),
                requis(p, docs), vehicule, estComplet(p, docs) && vehicule);
    }

    /** Envoie (ou remplace) un document. Un dossier refusé repasse automatiquement en attente de validation. */
    public DocumentDto ajouterDocument(Long utilisateurId, TypeDocumentTransporteur type, LocalDate dateExpiration,
                                       MultipartFile fichier) {
        ProfilTransporteur p = profil(utilisateurId);
        Utilisateur u = p.getUtilisateur();

        if (!type.requisPour(p.isSociete())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Ce document ne concerne que les sociétés");
        }
        if (type.isExpirationObligatoire() && dateExpiration == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "La date d'expiration est obligatoire pour ce document");
        }
        if (dateExpiration != null && dateExpiration.isBefore(LocalDate.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Ce document est déjà expiré");
        }

        // Le nouveau fichier est enregistré d'abord : en cas d'échec, rien n'est modifié
        FichierStocke stocke = stockage.enregistrer(fichier, "transporteurs/" + utilisateurId);

        documents.findByUtilisateurIdAndType(utilisateurId, type).ifPresent(ancien -> {
            documents.delete(ancien);
            documents.flush();                       // contrainte unique (transporteur, type)
            stockage.supprimer(ancien.getCheminFichier());
        });

        DocumentTransporteur doc = new DocumentTransporteur();
        doc.setUtilisateur(u);
        doc.setType(type);
        doc.setDateExpiration(dateExpiration);
        doc.setNomFichier(stocke.nomOriginal());
        doc.setCheminFichier(stocke.chemin());
        doc.setContentType(stocke.contentType());
        doc.setTaille(stocke.taille());
        doc.setStatut(StatutDocument.EN_ATTENTE);
        documents.save(doc);

        if (u.getStatut() == StatutCompte.REFUSE) {
            u.setStatut(StatutCompte.EN_ATTENTE_VALIDATION);
            p.setMotifRefus(null);
        }
        return DocumentDto.from(doc);
    }

    public void supprimerDocument(Long utilisateurId, Long documentId) {
        DocumentTransporteur doc = documents.findByIdAndUtilisateurId(documentId, utilisateurId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "DOCUMENT_INTROUVABLE", "Document introuvable"));
        if (doc.getStatut() == StatutDocument.VALIDE && doc.getUtilisateur().getStatut() == StatutCompte.ACTIF) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Un document validé ne peut pas être supprimé. Envoyez une nouvelle version pour le remplacer.");
        }
        documents.delete(doc);
        documents.flush();
        stockage.supprimer(doc.getCheminFichier());
    }

    public record Fichier(Resource ressource, String contentType, String nom) {
    }

    /** Fichier visible par son propriétaire et par l'administrateur. */
    @Transactional(readOnly = true)
    public Fichier fichier(Long documentId, Long utilisateurId, boolean admin) {
        DocumentTransporteur doc = (admin
                ? documents.findById(documentId)
                : documents.findByIdAndUtilisateurId(documentId, utilisateurId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "DOCUMENT_INTROUVABLE", "Document introuvable"));
        return new Fichier(stockage.charger(doc.getCheminFichier()), doc.getContentType(), doc.getNomFichier());
    }

    // ---------- Règles du dossier ----------

    public static List<TypeDocumentTransporteur> typesRequis(boolean societe) {
        return Arrays.stream(TypeDocumentTransporteur.values()).filter(t -> t.requisPour(societe)).toList();
    }

    /** Complet = tous les documents exigés ont été envoyés (et aucun n'est refusé). */
    public static boolean estComplet(ProfilTransporteur p, List<DocumentTransporteur> docs) {
        Set<TypeDocumentTransporteur> envoyes = docs.stream()
                .filter(d -> d.getStatut() != StatutDocument.REFUSE)
                .map(DocumentTransporteur::getType)
                .collect(Collectors.toSet());
        return envoyes.containsAll(typesRequis(p.isSociete()));
    }

    /**
     * Premier véhicule de la flotte dont les trois documents ont été envoyés (aucun refusé).
     * Un transporteur doit en avoir au moins un pour que son compte soit validé.
     */
    @Transactional(readOnly = true)
    public Optional<Vehicule> vehiculePret(Long utilisateurId) {
        return vehicules.findByTransporteurIdAndSupprimeLeIsNullOrderByCreeLeDesc(utilisateurId).stream()
                .filter(v -> ReglesVehicule.documentsComplets(v.getDocuments()))
                .findFirst();
    }

    private static List<DocumentRequisDto> requis(ProfilTransporteur p, List<DocumentTransporteur> docs) {
        Set<TypeDocumentTransporteur> envoyes = docs.stream().map(DocumentTransporteur::getType).collect(Collectors.toSet());
        return typesRequis(p.isSociete()).stream()
                .map(t -> new DocumentRequisDto(t, t.isExpirationObligatoire(), envoyes.contains(t)))
                .toList();
    }

    ProfilTransporteur profil(Long utilisateurId) {
        return profils.findWithDetailsByUtilisateurId(utilisateurId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Profil transporteur introuvable"));
    }
}
