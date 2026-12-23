package tn.transigo.auth.refresh;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    @Modifying
    @Query("update RefreshToken r set r.revoque = true where r.utilisateur.id = :utilisateurId and r.revoque = false")
    int revoquerTous(@Param("utilisateurId") Long utilisateurId);

    @Modifying
    @Query("delete from RefreshToken r where r.expireLe < :limite")
    int supprimerExpiresAvant(@Param("limite") Instant limite);

    @org.springframework.data.jpa.repository.Modifying
    @Query("delete from RefreshToken r where r.utilisateur.id = :utilisateurId")
    void supprimerPourUtilisateur(@org.springframework.data.repository.query.Param("utilisateurId") Long utilisateurId);
}
