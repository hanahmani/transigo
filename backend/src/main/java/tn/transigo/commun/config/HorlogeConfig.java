package tn.transigo.commun.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import tn.transigo.referentiel.Fuseau;

import java.time.Clock;

/**
 * Horloge injectable : permet de tester les délais (codes SMS, expirations) sans attendre.
 * « Aujourd'hui » suit l'heure de Tunis, même sur un serveur en UTC ; pour une course, voir {@link Fuseau}.
 */
@Configuration
public class HorlogeConfig {

    @Bean
    public Clock clock() {
        return Clock.system(Fuseau.TUNISIE);
    }
}
