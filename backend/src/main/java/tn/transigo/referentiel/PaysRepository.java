package tn.transigo.referentiel;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaysRepository extends JpaRepository<Pays, String> {

    List<Pays> findByActifTrueOrderByOrdreAsc();

    Optional<Pays> findByCodeAndActifTrue(String code);
}
