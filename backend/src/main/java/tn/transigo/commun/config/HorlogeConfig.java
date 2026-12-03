package tn.transigo.commun.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

/** Horloge injectable : permet de tester les délais (codes SMS, expirations) sans attendre. */
@Configuration
public class HorlogeConfig {

    @Bean
    public Clock clock() {
        return Clock.systemDefaultZone();
    }
}
