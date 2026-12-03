package tn.transigo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TransigoApplication {

    public static void main(String[] args) {
        SpringApplication.run(TransigoApplication.class, args);
    }
}
