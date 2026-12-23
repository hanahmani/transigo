package tn.transigo.annonce;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.transigo.commun.exception.ApiException;
import tn.transigo.flotte.Conformite;
import tn.transigo.flotte.Vehicule;
import tn.transigo.flotte.VehiculeRepository;
import tn.transigo.referentiel.Activite;
import tn.transigo.referentiel.CategorieVehicule;
import tn.transigo.referentiel.Pays;
import tn.transigo.transporteur.ProfilTransporteur;
import tn.transigo.transporteur.ProfilTransporteurRepository;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Une annonce est « compatible » avec un transporteur si l'un de ses véhicules utilisables (disponible, documents
 * valides) couvre l'activité, la charge ou les places, et le type de véhicule souhaité, et si le départ ou
 * l'arrivée est dans un pays qu'il dessert. Même règle pour le fil, les notifications et l'envoi d'offres.
 */
@Service
@Transactional(readOnly = true)
public class Compatibilite {

    public record Capacites(Set<Activite> activites, Set<String> pays, int poidsMaxKg, int placesMax,
                            Set<Long> categories, List<Vehicule> vehicules) {
        public boolean vide() {
            return activites.isEmpty() || pays.isEmpty();
        }
    }

    private final ProfilTransporteurRepository profils;
    private final VehiculeRepository vehicules;
    private final Clock clock;

    public Compatibilite(ProfilTransporteurRepository profils, VehiculeRepository vehicules, Clock clock) {
        this.profils = profils;
        this.vehicules = vehicules;
        this.clock = clock;
    }

    public Capacites de(Long utilisateurId) {
        ProfilTransporteur profil = profils.findWithDetailsByUtilisateurId(utilisateurId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Profil transporteur introuvable"));
        LocalDate aujourdhui = LocalDate.now(clock);
        List<Vehicule> utilisables = vehicules.findByTransporteurIdAndSupprimeLeIsNullOrderByCreeLeDesc(utilisateurId)
                .stream()
                .filter(v -> Conformite.estUtilisable(v, aujourdhui))
                .filter(v -> profil.getActivites().contains(v.getActivite()))
                .toList();
        Set<Activite> activites = utilisables.stream().map(Vehicule::getActivite)
                .collect(Collectors.toCollection(() -> EnumSet.noneOf(Activite.class)));
        int poidsMaxKg = utilisables.stream()
                .filter(v -> v.getActivite() == Activite.MARCHANDISE && v.getCapaciteTonnes() != null)
                .mapToInt(v -> v.getCapaciteTonnes().multiply(BigDecimal.valueOf(1000)).intValue())
                .max().orElse(0);
        int placesMax = utilisables.stream()
                .filter(v -> v.getActivite() == Activite.BUS && v.getNbPlaces() != null)
                .mapToInt(Vehicule::getNbPlaces).sum();
        Set<Long> categories = utilisables.stream().map(v -> v.getCategorie().getId()).collect(Collectors.toSet());
        Set<String> pays = profil.getPaysDesservis().stream().map(Pays::getCode).collect(Collectors.toSet());
        return new Capacites(activites, pays, poidsMaxKg, placesMax, categories, utilisables);
    }

    public static boolean compatible(Annonce a, Capacites c) {
        boolean categorie = a.getCategories().isEmpty()
                || a.getCategories().stream().map(CategorieVehicule::getId).anyMatch(c.categories()::contains);
        return c.activites().contains(a.getActivite())
                && (c.pays().contains(a.getDepart().getPays()) || c.pays().contains(a.getArrivee().getPays()))
                && (a.getPoidsKg() == null || a.getPoidsKg() <= c.poidsMaxKg())
                && (a.getNbPlaces() == null || a.getNbPlaces() <= c.placesMax())
                && categorie;
    }

    /**
     * Pays du départ et de l'arrivée, sans doublon. Ne pas utiliser Set.of ici : il lève une exception
     * quand les deux pays sont identiques, c'est-à-dire pour tout trajet à l'intérieur d'un même pays.
     */
    static Set<String> paysConcernes(Annonce a) {
        return Stream.of(a.getDepart(), a.getArrivee()).map(Lieu::getPays).collect(Collectors.toSet());
    }

    /** Transporteurs à prévenir d'une nouvelle annonce. */
    public List<Long> transporteursCompatibles(Annonce a) {
        return profils.candidats(a.getActivite(), paysConcernes(a)).stream()
                .filter(id -> compatible(a, de(id)))
                .toList();
    }
}
