package tn.transigo.commun.stockage;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import tn.transigo.commun.exception.ApiException;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Arrays;
import java.util.Map;
import java.util.UUID;

/**
 * Stockage des fichiers envoyés (documents, plus tard photos et preuves de livraison)
 * sur le disque du serveur. Pourra être remplacé par MinIO / S3 sans toucher au reste du code.
 */
@Service
public class StockageService {

    private static final Logger log = LoggerFactory.getLogger(StockageService.class);

    /** Formats acceptés et extension associée. */
    private static final Map<String, String> FORMATS = Map.of(
            "application/pdf", "pdf",
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp");

    private final Path racine;

    public StockageService(@Value("${app.stockage.dossier}") String dossier) {
        this.racine = Paths.get(dossier).toAbsolutePath().normalize();
        try {
            Files.createDirectories(racine);
        } catch (IOException e) {
            throw new UncheckedIOException("Impossible de créer le dossier de stockage " + racine, e);
        }
    }

    public record FichierStocke(String chemin, String contentType, long taille, String nomOriginal) {
    }

    public FichierStocke enregistrer(MultipartFile fichier, String sousDossier) {
        if (fichier == null || fichier.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Aucun fichier envoyé");
        }
        String extension = FORMATS.get(fichier.getContentType());
        if (extension == null || !contenuConforme(fichier, extension)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "FORMAT_FICHIER", "Format accepté : PDF, JPG, PNG ou WEBP");
        }

        Path dossier = securiser(racine.resolve(sousDossier));
        Path cible = dossier.resolve(UUID.randomUUID() + "." + extension);
        try {
            Files.createDirectories(dossier);
            try (InputStream in = fichier.getInputStream()) {
                Files.copy(in, cible);
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Échec de l'enregistrement du fichier", e);
        }
        String chemin = racine.relativize(cible).toString().replace('\\', '/');
        return new FichierStocke(chemin, fichier.getContentType(), fichier.getSize(),
                nomOriginal(fichier.getOriginalFilename(), extension));
    }

    public Resource charger(String chemin) {
        Path fichier = securiser(racine.resolve(chemin));
        if (!Files.isRegularFile(fichier)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "DOCUMENT_INTROUVABLE", "Fichier introuvable");
        }
        return new FileSystemResource(fichier);
    }

    public void supprimer(String chemin) {
        try {
            Files.deleteIfExists(securiser(racine.resolve(chemin)));
        } catch (IOException | ApiException e) {
            log.warn("Impossible de supprimer le fichier {} : {}", chemin, e.getMessage());
        }
    }

    /** Empêche toute sortie du dossier de stockage (attaque par "../"). */
    private Path securiser(Path chemin) {
        Path normalise = chemin.toAbsolutePath().normalize();
        if (!normalise.startsWith(racine)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chemin de fichier invalide");
        }
        return normalise;
    }

    /** Vérifie les premiers octets : le type annoncé par le navigateur peut être falsifié. */
    private static boolean contenuConforme(MultipartFile fichier, String extension) {
        byte[] entete = new byte[12];
        try (InputStream in = fichier.getInputStream()) {
            if (in.readNBytes(entete, 0, entete.length) < 4) {
                return false;
            }
        } catch (IOException e) {
            return false;
        }
        return switch (extension) {
            case "pdf" -> commencePar(entete, 0x25, 0x50, 0x44, 0x46);                  // %PDF
            case "jpg" -> commencePar(entete, 0xFF, 0xD8, 0xFF);
            case "png" -> commencePar(entete, 0x89, 0x50, 0x4E, 0x47);
            case "webp" -> commencePar(entete, 0x52, 0x49, 0x46, 0x46)                    // RIFF....WEBP
                    && entete[8] == 'W' && entete[9] == 'E' && entete[10] == 'B' && entete[11] == 'P';
            default -> false;
        };
    }

    private static boolean commencePar(byte[] donnees, int... octets) {
        for (int i = 0; i < octets.length; i++) {
            if ((donnees[i] & 0xFF) != octets[i]) {
                return false;
            }
        }
        return true;
    }

    private static String nomOriginal(String nom, String extension) {
        if (nom == null || nom.isBlank()) {
            return "document." + extension;
        }
        String simple = Arrays.stream(nom.split("[/\\\\]")).reduce((a, b) -> b).orElse(nom).trim();
        return simple.length() > 200 ? simple.substring(simple.length() - 200) : simple;
    }
}
