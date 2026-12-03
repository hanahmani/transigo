package tn.transigo.referentiel;

public final class ReferentielDtos {

    private ReferentielDtos() {
    }

    public record GouvernoratDto(String code, String nomFr, String nomAr) {
        public static GouvernoratDto from(Gouvernorat g) {
            return new GouvernoratDto(g.getCode(), g.getNomFr(), g.getNomAr());
        }
    }

    public record CategorieVehiculeDto(Long id, String code, Activite activite, String libelleFr, String libelleAr,
                                       String capaciteFr, String capaciteAr, String icone) {
        public static CategorieVehiculeDto from(CategorieVehicule c) {
            return new CategorieVehiculeDto(c.getId(), c.getCode(), c.getActivite(), c.getLibelleFr(),
                    c.getLibelleAr(), c.getCapaciteFr(), c.getCapaciteAr(), c.getIcone());
        }
    }
}
