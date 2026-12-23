package tn.transigo.annonce;

import java.util.EnumSet;
import java.util.Set;

/**
 * Cycle de vie d'une annonce :
 * BROUILLON → PUBLIEE → OFFRES_RECUES → CONFIRMEE → EN_COURS → LIVREE → CLOTUREE,
 * avec ANNULEE (par le client) et EXPIREE (date passée sans confirmation).
 */
public enum StatutAnnonce {
    BROUILLON, PUBLIEE, OFFRES_RECUES, CONFIRMEE, EN_COURS, LIVREE, CLOTUREE, ANNULEE, EXPIREE;

    /** Statuts dans lesquels l'annonce est visible des transporteurs et attend des offres. */
    public static final Set<StatutAnnonce> OUVERTES = EnumSet.of(PUBLIEE, OFFRES_RECUES);

    public boolean estOuverte() {
        return OUVERTES.contains(this);
    }

    /** Le client peut annuler tant que la course n'a pas commencé (une commission éventuelle est alors remboursée). */
    public boolean annulable() {
        return this == BROUILLON || estOuverte() || this == CONFIRMEE;
    }
}
