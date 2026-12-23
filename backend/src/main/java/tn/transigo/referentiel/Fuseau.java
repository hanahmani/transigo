package tn.transigo.referentiel;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;

/** Date du jour dans un pays, quel que soit le fuseau du serveur (UTC dans Docker). */
public final class Fuseau {

    public static final ZoneId TUNISIE = ZoneId.of("Africa/Tunis");

    private static final Map<String, String> ZONES = Map.ofEntries(
            Map.entry("TN", "Africa/Tunis"), Map.entry("FR", "Europe/Paris"), Map.entry("IT", "Europe/Rome"),
            Map.entry("DE", "Europe/Berlin"), Map.entry("ES", "Europe/Madrid"), Map.entry("BE", "Europe/Brussels"),
            Map.entry("NL", "Europe/Amsterdam"), Map.entry("CH", "Europe/Zurich"), Map.entry("GB", "Europe/London"),
            Map.entry("PT", "Europe/Lisbon"), Map.entry("LU", "Europe/Luxembourg"), Map.entry("AT", "Europe/Vienna"),
            Map.entry("IE", "Europe/Dublin"), Map.entry("MT", "Europe/Malta"), Map.entry("GR", "Europe/Athens"),
            Map.entry("PL", "Europe/Warsaw"), Map.entry("CZ", "Europe/Prague"), Map.entry("SK", "Europe/Bratislava"),
            Map.entry("HU", "Europe/Budapest"), Map.entry("SI", "Europe/Ljubljana"), Map.entry("HR", "Europe/Zagreb"),
            Map.entry("RO", "Europe/Bucharest"), Map.entry("BG", "Europe/Sofia"), Map.entry("DK", "Europe/Copenhagen"),
            Map.entry("SE", "Europe/Stockholm"), Map.entry("FI", "Europe/Helsinki"), Map.entry("NO", "Europe/Oslo"),
            Map.entry("EE", "Europe/Tallinn"), Map.entry("LV", "Europe/Riga"), Map.entry("LT", "Europe/Vilnius"),
            Map.entry("CY", "Asia/Nicosia"));

    private Fuseau() {
    }

    /** Un pays absent de la liste suit l'heure de Tunis. */
    public static ZoneId de(String codePays) {
        String zone = codePays == null ? null : ZONES.get(codePays);
        return zone == null ? TUNISIE : ZoneId.of(zone);
    }

    public static LocalDate aujourdhui(Clock clock, String codePays) {
        return LocalDate.now(clock.withZone(de(codePays)));
    }
}
