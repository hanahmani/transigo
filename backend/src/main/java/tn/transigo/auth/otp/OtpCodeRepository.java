package tn.transigo.auth.otp;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface OtpCodeRepository extends JpaRepository<OtpCode, Long> {

    long countByTelephoneAndCreeLeAfter(String telephone, Instant depuis);

    long countByIpAndCreeLeAfter(String ip, Instant depuis);

    Optional<OtpCode> findFirstByTelephoneOrderByCreeLeDesc(String telephone);

    Optional<OtpCode> findFirstByTelephoneAndObjetAndUtiliseFalseOrderByCreeLeDesc(String telephone, ObjetOtp objet);

    @Modifying
    @Query("update OtpCode o set o.utilise = true where o.telephone = :telephone and o.objet = :objet and o.utilise = false")
    int invalider(@Param("telephone") String telephone, @Param("objet") ObjetOtp objet);

    @Modifying
    @Query("delete from OtpCode o where o.creeLe < :limite")
    int supprimerAvant(@Param("limite") Instant limite);
}
