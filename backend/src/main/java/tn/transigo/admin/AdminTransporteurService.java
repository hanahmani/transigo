package tn.transigo.admin;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.flotte.Vehicule;
import tn.transigo.transporteur.DossierDtos.DossierDto;
import tn.transigo.transporteur.DossierDtos.PageDto;
import tn.transigo.transporteur.DossierDtos.TransporteurResumeDto;
import tn.transigo.transporteur.DossierService;
import tn.transigo.transporteur.ProfilTransporteur;
import tn.transigo.transporteur.ProfilTransporteurRepository;
import tn.transigo.transporteur.document.DocumentTransporteur;
import tn.transigo.transporteur.document.DocumentTransporteurRepository;
import tn.transigo.transporteur.document.StatutDocument;
import tn.transigo.utilisateur.Role;
import tn.transigo.utilisateur.StatutCompte;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;

import java.time.Instant;
import java.util.List;
import java.util.Set;

/** Validation des comptes transporteurs par l'administrateur. */
@Service
@Transactional
public class AdminTransporteurService {

    private static final Set<StatutCompte> A_TRAITER = Set.of(StatutCompte.EN_ATTENTE_VALIDATION, StatutCompte.REFUSE);

    private final UtilisateurRepository utilisateurs;
    private final ProfilTransporteurRepository profils;
    private final DocumentTransporteurRepository documents;
    private final DossierService dossierService;
    private final tn.transigo.notification.NotificationService notifications;

    public AdminTransporteurService(UtilisateurRepository utilisateurs, ProfilTransporteurRepository profils,
                                    DocumentTransporteurRepository documents, DossierService dossierService,
                                    tn.transigo.notification.NotificationService notifications) {
        this.notifications = notifications;
        this.utilisateurs = utilisateurs;
        this.profils = profils;
        this.documents = documents;
        this.dossierService = dossierService;
    }

    @Transactional(readOnly = true)
    public PageDto<TransporteurResumeDto> lister(StatutCompte statut, int page, int taille) {
        Page<Utilisateur> resultat = utilisateurs.findByRoleAndStatutAndSupprimeLeIsNull(Role.TRANSPORTEUR, statut,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(taille, 1), 100), Sort.by("creeLe").ascending()));
        List<TransporteurResumeDto> contenu = resultat.getContent().stream().map(this::resume).toList();
        return new PageDto<>(contenu, resultat.getNumber(), resultat.getSize(),
                resultat.getTotalElements(), resultat.getTotalPages());
    }

    @Transactional(readOnly = true)
    public DossierDto detail(Long id) {
        transporteur(id);
        return dossierService.dossier(id);
    }

    /**
     * Valide le compte : le dossier doit être complet et au moins un véhicule doit avoir ses trois documents.
     * Les documents en attente (du transporteur et de ce véhicule) sont validés avec lui.
     */
    public DossierDto valider(Long id) {
        Utilisateur u = transporteur(id);
        if (!A_TRAITER.contains(u.getStatut())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "COMPTE_PAS_EN_ATTENTE", "Ce compte n'est pas en attente de validation");
        }
        ProfilTransporteur p = profils.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "TRANSPORTEUR_INTROUVABLE", "Profil transporteur introuvable"));
        List<DocumentTransporteur> docs = documents.findByUtilisateurIdOrderByTypeAsc(id);
        if (!DossierService.estComplet(p, docs)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "DOSSIER_INCOMPLET",
                    "Dossier incomplet : tous les documents exigés doivent être envoyés avant la validation.");
        }
        Vehicule vehicule = dossierService.vehiculePret(id)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "VEHICULE_MANQUANT",
                        "Le transporteur doit enregistrer au moins un véhicule avec ses trois documents."));
        docs.stream().filter(d -> d.getStatut() == StatutDocument.EN_ATTENTE)
                .forEach(d -> d.setStatut(StatutDocument.VALIDE));
        vehicule.getDocuments().stream()
                .filter(d -> d.getStatut() == tn.transigo.flotte.document.StatutDocument.EN_ATTENTE)
                .forEach(d -> d.setStatut(tn.transigo.flotte.document.StatutDocument.VALIDE));
        u.setStatut(StatutCompte.ACTIF);
        p.setMotifRefus(null);
        p.setValideLe(Instant.now());
        notifications.notifier(id, tn.transigo.notification.TypeNotification.COMPTE_VALIDE, java.util.Map.of(), "/transporteur");
        return dossierService.dossier(id);
    }

    /** Refuse le compte avec un motif visible par le transporteur, qui peut alors corriger son dossier. */
    public DossierDto refuser(Long id, String motif) {
        Utilisateur u = transporteur(id);
        if (!A_TRAITER.contains(u.getStatut())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "COMPTE_PAS_EN_ATTENTE", "Ce compte n'est pas en attente de validation");
        }
        ProfilTransporteur p = profils.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "TRANSPORTEUR_INTROUVABLE", "Profil transporteur introuvable"));
        u.setStatut(StatutCompte.REFUSE);
        p.setMotifRefus(motif.trim());
        notifications.notifier(id, tn.transigo.notification.TypeNotification.COMPTE_REFUSE,
                java.util.Map.of("motif", motif.trim()), "/transporteur/dossier");
        return dossierService.dossier(id);
    }

    private TransporteurResumeDto resume(Utilisateur u) {
        ProfilTransporteur p = profils.findWithDetailsByUtilisateurId(u.getId()).orElse(null);
        boolean complet = p != null && DossierService.estComplet(p, documents.findByUtilisateurIdOrderByTypeAsc(u.getId()))
                && dossierService.vehiculePret(u.getId()).isPresent();
        return new TransporteurResumeDto(u.getId(), u.getPrenom(), u.getNom(), u.getTelephone(),
                p == null ? null : p.getVille(),
                u.getPaysCode(),
                p == null ? null : p.getRaisonSociale(),
                p == null ? Set.of() : Set.copyOf(p.getActivites()),
                u.getStatut(), complet, u.getCreeLe());
    }

    private Utilisateur transporteur(Long id) {
        return utilisateurs.findById(id)
                .filter(u -> u.getRole() == Role.TRANSPORTEUR && u.getSupprimeLe() == null)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "TRANSPORTEUR_INTROUVABLE", "Transporteur introuvable"));
    }
}
