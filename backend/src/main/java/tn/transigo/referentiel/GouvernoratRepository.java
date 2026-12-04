package tn.transigo.referentiel;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GouvernoratRepository extends JpaRepository<Gouvernorat, String> {
    List<Gouvernorat> findAllByOrderByOrdreAsc();
}
