package tn.transigo.support;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.transporteur.DossierDtos.PageDto;
import tn.transigo.utilisateur.Utilisateur;
import tn.transigo.utilisateur.UtilisateurRepository;

import java.time.Duration;
import java.time.Instant;

@Service
@Transactional
public class SupportService {

    /** Au plus 5 messages par heure pour un même contact. */
    static final int MESSAGES_PAR_HEURE = 5;

    public record MessageRequest(String nom, String contact, SujetMessage sujet, String message) {
    }

    public record MessageDto(Long id, Long utilisateurId, String nom, String contact, SujetMessage sujet, String message,
                             MessageSupport.Statut statut, String noteAdmin, Instant creeLe, Instant traiteLe) {
        static MessageDto from(MessageSupport m) {
            return new MessageDto(m.getId(), m.getUtilisateurId(), m.getNom(), m.getContact(), m.getSujet(), m.getMessage(),
                    m.getStatut(), m.getNoteAdmin(), m.getCreeLe(), m.getTraiteLe());
        }
    }

    private final MessageSupportRepository messages;
    private final UtilisateurRepository utilisateurs;

    public SupportService(MessageSupportRepository messages, UtilisateurRepository utilisateurs) {
        this.messages = messages;
        this.utilisateurs = utilisateurs;
    }

    /** Un utilisateur connecté n'a pas à saisir son nom ni son contact : ceux du compte sont utilisés. */
    public void envoyer(MessageRequest req, Long utilisateurId) {
        MessageSupport m = new MessageSupport();
        if (utilisateurId != null) {
            Utilisateur u = utilisateurs.findById(utilisateurId).orElseThrow();
            m.setUtilisateurId(u.getId());
            m.setNom(u.getPrenom() + " " + u.getNom());
            m.setContact(u.getTelephone() != null ? u.getTelephone() : u.getEmail());
        } else {
            if (blanc(req.nom()) || blanc(req.contact())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "CONTACT_REQUIS", "Indiquez votre nom et un téléphone ou un e-mail");
            }
            m.setNom(req.nom().trim());
            m.setContact(req.contact().trim());
        }
        if (messages.countByContactAndCreeLeAfter(m.getContact(), Instant.now().minus(Duration.ofHours(1))) >= MESSAGES_PAR_HEURE) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TROP_DE_MESSAGES",
                    "Vous avez déjà envoyé plusieurs messages : nous vous répondons au plus vite");
        }
        m.setSujet(req.sujet());
        m.setMessage(req.message().trim());
        messages.save(m);
    }

    @Transactional(readOnly = true)
    public PageDto<MessageDto> lister(MessageSupport.Statut statut, int page) {
        var p = messages.findByStatutOrderByCreeLeDesc(statut, PageRequest.of(Math.max(page, 0), 30));
        return new PageDto<>(p.getContent().stream().map(MessageDto::from).toList(), p.getNumber(), p.getSize(),
                p.getTotalElements(), p.getTotalPages());
    }

    public MessageDto traiter(Long id, String note) {
        MessageSupport m = messages.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MESSAGE_INTROUVABLE", "Message introuvable"));
        m.setStatut(MessageSupport.Statut.TRAITE);
        m.setNoteAdmin(blanc(note) ? null : note.trim());
        m.setTraiteLe(Instant.now());
        return MessageDto.from(m);
    }

    private static boolean blanc(String s) {
        return s == null || s.isBlank();
    }
}
