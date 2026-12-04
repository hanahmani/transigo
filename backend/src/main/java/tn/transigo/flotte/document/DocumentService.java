package tn.transigo.flotte.document;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.flotte.dto.FlotteDtos.DocumentDto;
import tn.transigo.flotte.dto.FlotteDtos.DocumentEnAttenteDto;
import tn.transigo.commun.stockage.StockageService;
import tn.transigo.transporteur.ProfilTransporteur;
import tn.transigo.transporteur.ProfilTransporteurRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Consultation des fichiers et vérification des documents par l'administrateur. */
@Service
@Transactional
public class DocumentService {

    private final DocumentVehiculeRepository repository;
    private final StockageService stockage;
    private final ProfilTransporteurRepository profils;

    public DocumentService(DocumentVehiculeRepository repository, StockageService stockage,
                           ProfilTransporteurRepository profils) {
        this.repository = repository;
        this.stockage = stockage;
        this.profils = profils;
    }

    public record Fichier(Resource ressource, String contentType, String nom) {
    }

    /** Le fichier est accessible à l'administrateur et au transporteur propriétaire du véhicule. */
    @Transactional(readOnly = true)
    public Fichier fichier(Long documentId, Long utilisateurId, boolean admin) {
        DocumentVehicule doc = repository.findWithVehiculeById(documentId)
                .filter(d -> admin || d.getVehicule().getTransporteur().getId().equals(utilisateurId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Document introuvable"));
        return new Fichier(stockage.charger(doc.getCheminFichier()), doc.getContentType(), doc.getNomFichier());
    }

    @Transactional(readOnly = true)
    public List<DocumentEnAttenteDto> enAttente() {
        List<DocumentVehicule> docs = repository.findByStatutOrderByCreeLeAsc(StatutDocument.EN_ATTENTE);
        // Raisons sociales chargées en une seule requête (pas de N+1).
        List<Long> transporteurIds = docs.stream()
                .map(d -> d.getVehicule().getTransporteur().getId()).distinct().toList();
        Map<Long, String> entreprises = profils.findAllById(transporteurIds).stream()
                .filter(p -> p.getRaisonSociale() != null)
                .collect(Collectors.toMap(ProfilTransporteur::getUtilisateurId, ProfilTransporteur::getRaisonSociale));
        return docs.stream()
                .map(d -> DocumentEnAttenteDto.from(d, entreprises.get(d.getVehicule().getTransporteur().getId())))
                .toList();
    }

    public DocumentDto valider(Long id) {
        DocumentVehicule doc = trouver(id);
        doc.setStatut(StatutDocument.VALIDE);
        doc.setMotifRefus(null);
        return DocumentDto.from(doc, LocalDate.now());
    }

    public DocumentDto refuser(Long id, String motif) {
        DocumentVehicule doc = trouver(id);
        doc.setStatut(StatutDocument.REFUSE);
        doc.setMotifRefus(motif.trim());
        return DocumentDto.from(doc, LocalDate.now());
    }

    private DocumentVehicule trouver(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Document introuvable"));
    }
}
