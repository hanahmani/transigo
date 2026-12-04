package tn.transigo.referentiel;

public final class ReferentielDtos {

    private ReferentielDtos() {
    }

    public record PaysDto(String code, String nomFr, String nomEn, String indicatif, String devise, boolean ue) {
        public static PaysDto from(Pays p) {
            return new PaysDto(p.getCode(), p.getNomFr(), p.getNomEn(), p.getIndicatif(), p.getDevise(), p.isUe());
        }
    }

    public record RegionDto(String code, String paysCode, String nomFr, String nomEn) {
        public static RegionDto from(Region r) {
            return new RegionDto(r.getCode(), r.getPaysCode(), r.getNomFr(), r.getNomEn());
        }
    }

    public record CategorieVehiculeDto(Long id, String code, Activite activite, String libelleFr, String libelleEn,
                                       String capaciteFr, String capaciteEn, String icone) {
        public static CategorieVehiculeDto from(CategorieVehicule c) {
            return new CategorieVehiculeDto(c.getId(), c.getCode(), c.getActivite(), c.getLibelleFr(),
                    c.getLibelleEn(), c.getCapaciteFr(), c.getCapaciteEn(), c.getIcone());
        }
    }
}
