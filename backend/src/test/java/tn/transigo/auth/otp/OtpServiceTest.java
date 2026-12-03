package tn.transigo.auth.otp;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import tn.transigo.commun.exception.ApiException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class OtpServiceTest {

    private static final String TEL = "+21622123456";
    private static final Instant MAINTENANT = Instant.parse("2026-12-03T10:00:00Z");

    private OtpCodeRepository repository;
    private SmsGateway sms;
    private OtpService service;

    @BeforeEach
    void preparer() {
        repository = mock(OtpCodeRepository.class);
        sms = mock(SmsGateway.class);
        service = new OtpService(repository, sms, Clock.fixed(MAINTENANT, ZoneOffset.UTC));
        when(repository.findFirstByTelephoneOrderByCreeLeDesc(anyString())).thenReturn(Optional.empty());
        when(repository.countByTelephoneAndCreeLeAfter(anyString(), any())).thenReturn(0L);
        when(repository.countByIpAndCreeLeAfter(anyString(), any())).thenReturn(0L);
    }

    /** Envoie un code et le récupère dans le SMS "envoyé" (comme dans la console en développement). */
    private String envoyerEtLireCode() {
        service.envoyer(TEL, ObjetOtp.INSCRIPTION, "1.2.3.4");
        ArgumentCaptor<String> message = ArgumentCaptor.forClass(String.class);
        verify(sms).envoyer(eq(TEL), message.capture());
        Matcher m = Pattern.compile("(\\d{6})").matcher(message.getValue());
        assertTrue(m.find(), "le SMS doit contenir un code à 6 chiffres");
        return m.group(1);
    }

    private OtpCode dernierEnregistre() {
        ArgumentCaptor<OtpCode> otp = ArgumentCaptor.forClass(OtpCode.class);
        verify(repository).save(otp.capture());
        return otp.getValue();
    }

    @Test
    void envoieUnCodeHacheValableCinqMinutes() {
        String code = envoyerEtLireCode();
        OtpCode otp = dernierEnregistre();

        assertNotEquals(code, otp.getCodeHash(), "le code ne doit jamais être stocké en clair");
        assertEquals(MAINTENANT.plus(Duration.ofMinutes(5)), otp.getExpireLe());
        verify(repository).invalider(TEL, ObjetOtp.INSCRIPTION);
    }

    @Test
    void refuseUnNouvelEnvoiAvantDeuxMinutes() {
        OtpCode precedent = new OtpCode();
        precedent.setCreeLe(MAINTENANT.minusSeconds(60));
        when(repository.findFirstByTelephoneOrderByCreeLeDesc(TEL)).thenReturn(Optional.of(precedent));

        ApiException e = assertThrows(ApiException.class, () -> service.envoyer(TEL, ObjetOtp.INSCRIPTION, null));
        assertEquals("ATTENTE_RENVOI", e.getCode());
        assertTrue(e.getMessage().contains("60"));
        verifyNoInteractions(sms);
    }

    @Test
    void refuseAuDelaDeCinqSmsParJour() {
        when(repository.countByTelephoneAndCreeLeAfter(eq(TEL), any())).thenReturn(5L);

        ApiException e = assertThrows(ApiException.class, () -> service.envoyer(TEL, ObjetOtp.INSCRIPTION, null));
        assertEquals("LIMITE_SMS", e.getCode());
        verifyNoInteractions(sms);
    }

    @Test
    void accepteLeBonCode() {
        String code = envoyerEtLireCode();
        OtpCode otp = dernierEnregistre();
        when(repository.findFirstByTelephoneAndObjetAndUtiliseFalseOrderByCreeLeDesc(TEL, ObjetOtp.INSCRIPTION))
                .thenReturn(Optional.of(otp));

        service.verifier(TEL, ObjetOtp.INSCRIPTION, code);

        assertTrue(otp.isUtilise());
    }

    @Test
    void compteLesErreursEtBloqueApresCinqEssais() {
        envoyerEtLireCode();
        OtpCode otp = dernierEnregistre();
        when(repository.findFirstByTelephoneAndObjetAndUtiliseFalseOrderByCreeLeDesc(TEL, ObjetOtp.INSCRIPTION))
                .thenReturn(Optional.of(otp));

        for (int i = 1; i <= 5; i++) {
            ApiException e = assertThrows(ApiException.class, () -> service.verifier(TEL, ObjetOtp.INSCRIPTION, "000000x"));
            assertEquals("CODE_INCORRECT", e.getCode());
            assertEquals(i, otp.getTentatives());
        }
        ApiException bloque = assertThrows(ApiException.class, () -> service.verifier(TEL, ObjetOtp.INSCRIPTION, "123456"));
        assertEquals("TROP_D_ESSAIS", bloque.getCode());
        assertFalse(otp.isUtilise());
    }

    @Test
    void refuseUnCodeExpire() {
        OtpCode otp = new OtpCode();
        otp.setCodeHash(OtpService.hacher(TEL, "123456"));
        otp.setExpireLe(MAINTENANT.minusSeconds(1));
        when(repository.findFirstByTelephoneAndObjetAndUtiliseFalseOrderByCreeLeDesc(TEL, ObjetOtp.INSCRIPTION))
                .thenReturn(Optional.of(otp));

        ApiException e = assertThrows(ApiException.class, () -> service.verifier(TEL, ObjetOtp.INSCRIPTION, "123456"));
        assertEquals("CODE_EXPIRE", e.getCode());
    }
}
