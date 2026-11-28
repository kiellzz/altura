package com.altura.api.service;

import com.altura.api.dto.InvestorProfileRequest;
import com.altura.api.dto.InvestorProfileResponse;
import com.altura.api.dto.InvestorDetailsResponse;
import com.altura.api.dto.OpenRoundResponse;
import com.altura.api.dto.RoundRequest;
import com.altura.api.dto.SegmentResponse;
import com.altura.api.dto.StartupProfileRequest;
import com.altura.api.dto.StartupProfileResponse;
import com.altura.api.dto.StartupDetailsResponse;
import com.altura.api.dto.TractionRequest;
import com.altura.api.exception.ApiException;
import com.altura.api.repository.AuthRepository;
import com.altura.api.repository.ProfileRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Constructor;
import java.lang.reflect.RecordComponent;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProfileServiceTest {
    private final UUID userId = UUID.randomUUID();
    private FakeProfileRepository repository;
    private ProfileService service;

    @BeforeEach
    void setUp() {
        repository = new FakeProfileRepository();
        service = new ProfileService(repository, new StartupAuthRepository(userId), new MatchCalculator());
    }

    @Test
    void rejectsTractionOlderThanTwelveMonths() {
        StartupProfileRequest request = validRequest(YearMonth.now().minusMonths(13).toString(), true);

        assertThatThrownBy(() -> service.saveStartup(userId, request))
                .isInstanceOfSatisfying(ApiException.class, exception -> {
                    assertThat(exception.status().value()).isEqualTo(400);
                    assertThat(exception.getMessage()).contains("últimos 12 meses");
                });
        assertThat(repository.findStartup(userId)).isEmpty();
    }

    @Test
    void rejectsTractionWithoutARealSignal() {
        StartupProfileRequest request = validRequest(YearMonth.now().toString(), false);

        assertThatThrownBy(() -> service.saveStartup(userId, request))
                .isInstanceOfSatisfying(ApiException.class, exception -> {
                    assertThat(exception.status().value()).isEqualTo(400);
                    assertThat(exception.getMessage()).contains("sinal real de tração");
                });
        assertThat(repository.findStartup(userId)).isEmpty();
    }

    @Test
    void identifiesAndProtectsDemoProfile() {
        ProfileService demoService = new ProfileService(repository,
                new StartupAuthRepository(userId, DemoAccounts.STARTUP_EMAIL), new MatchCalculator());

        assertThat(demoService.me(userId).demo()).isTrue();
        assertThatThrownBy(() -> demoService.saveStartup(userId,
                validRequest(YearMonth.now().toString(), true)))
                .isInstanceOfSatisfying(ApiException.class, exception -> {
                    assertThat(exception.status().value()).isEqualTo(403);
                    assertThat(exception.getMessage()).contains("demonstração");
                });
    // PER-03: aceita uma startup com dados de tração válidos e encaminha os dados ao repositório.
    @Test
    void savesValidStartupProfile() {
        StartupProfileRequest request = validRequest(YearMonth.now().toString(), true);

        service.saveStartup(userId, request);

        assertThat(repository.savedStartupUserId).isEqualTo(userId);
        assertThat(repository.savedStartupRequest).isEqualTo(request);
        assertThat(repository.startupSaveCount).isEqualTo(1);
    }

    // PER-04: uma segunda gravação do mesmo usuário deve utilizar os dados atualizados.
    @Test
    void updatesExistingStartupProfile() {
        StartupProfileRequest original = validRequest(YearMonth.now().toString(), true);
        StartupProfileRequest updated = startupRequestWithName("Startup Atualizada");

        service.saveStartup(userId, original);
        service.saveStartup(userId, updated);

        assertThat(repository.startupSaveCount).isEqualTo(2);
        assertThat(repository.savedStartupUserId).isEqualTo(userId);
        assertThat(repository.savedStartupRequest).isEqualTo(updated);
    }

    // PER-05: valida a delegação do cadastro de investidor para o repositório.
    // Os campos concretos de InvestorProfileRequest precisam ser conferidos com seu DTO.
    @Test
    void savesValidInvestorProfile() {
        service = new ProfileService(repository,
                new StartupAuthRepository(userId, "investidor"), new MatchCalculator());
        InvestorProfileRequest request = investorRequestForTest();

        service.saveInvestor(userId, request);

        assertThat(repository.savedInvestorUserId).isEqualTo(userId);
        assertThat(repository.savedInvestorRequest).isEqualTo(request);
        assertThat(repository.investorSaveCount).isEqualTo(1);
    }

    // PER-06: rejeita dados obrigatórios inválidos antes de persistir a startup.
    @Test
    void rejectsStartupWithInvalidRequiredFields() {
        StartupProfileRequest request = startupRequestWithName("");

        assertThatThrownBy(() -> service.saveStartup(userId, request))
                .isInstanceOf(ApiException.class);
        assertThat(repository.startupSaveCount).isZero();
    }

    private StartupProfileRequest startupRequestWithName(String name) {
        TractionRequest traction = new TractionRequest(
                YearMonth.now().toString(), new BigDecimal("12000"),
                null, null, null, null, "Receita validada com contratos recorrentes ativos.");
        return new StartupProfileRequest(
                "Responsável", name, "12345678000199", "Tração", 1L, List.of(2L),
                "Descrição válida da startup.", null, LocalDate.now().minusYears(2),
                "https://example.com", null, null, "Recife", "PE", null, null, null,
                new RoundRequest(new BigDecimal("500000"), BigDecimal.ZERO,
                        new BigDecimal("10"), "aberta", null), traction);
    }

    /**
     * Sem o código-fonte de InvestorProfileRequest, a montagem dos dados é provisória.
     * Usa os componentes declarados pelo record para evitar supor a assinatura do construtor.
     * Revisar valores de acordo com as regras de validação do DTO real antes da execução.
     */
    private InvestorProfileRequest investorRequestForTest() {
        try {
            RecordComponent[] fields = InvestorProfileRequest.class.getRecordComponents();
            if (fields == null) {
                throw new IllegalStateException("InvestorProfileRequest não é um record; revisar o teste PER-05.");
            }
            Class<?>[] types = new Class<?>[fields.length];
            Object[] values = new Object[fields.length];
            for (int i = 0; i < fields.length; i++) {
                types[i] = fields[i].getType();
                values[i] = investorFieldValue(fields[i].getName(), types[i]);
            }
            Constructor<InvestorProfileRequest> constructor = InvestorProfileRequest.class.getDeclaredConstructor(types);
            constructor.setAccessible(true);
            return constructor.newInstance(values);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("Adaptar a construção de InvestorProfileRequest no PER-05.", e);
        }
    }

    private Object investorFieldValue(String field, Class<?> type) {
        String key = field.toLowerCase(java.util.Locale.ROOT);
        if (type == String.class) {
            if (key.contains("email")) return "investidor@altura.local";
            if (key.contains("site") || key.contains("url") || key.contains("linkedin"))
                return "https://example.com";
            if (key.contains("uf") || key.equals("estado")) return "PE";
            if (key.contains("cidade")) return "Recife";
            if (key.contains("cnpj") || key.contains("cpf")) return "12345678000199";
            if (key.contains("tipo")) return "investidor";
            if (key.contains("tese") || key.contains("descricao") || key.contains("bio"))
                return "Investidor interessado em startups de tecnologia.";
            return "Investidor Teste";
        }
        if (type == BigDecimal.class) return new BigDecimal("1000000");
        if (type == Long.class || type == long.class) return 1L;
        if (type == Integer.class || type == int.class) return 1;
        if (type == Boolean.class || type == boolean.class) return true;
        if (type == LocalDate.class) return LocalDate.now().minusYears(3);
        if (type == UUID.class) return userId;
        if (type == List.class) return List.of(1L);
        return null;
    }

    private StartupProfileRequest validRequest(String referenceMonth, boolean withSignal) {
        TractionRequest traction = new TractionRequest(
                referenceMonth, withSignal ? new BigDecimal("12000") : BigDecimal.ZERO,
                null, null, null, null,
                "Receita validada com contratos recorrentes ativos.");
        return new StartupProfileRequest(
                "Responsável", "Startup Teste", "12345678000199", "Tração", 1L, List.of(2L),
                "Descrição válida da startup.", null, LocalDate.now().minusYears(2),
                "https://example.com", null, null, "Recife", "PE", null, null, null,
                new RoundRequest(new BigDecimal("500000"), BigDecimal.ZERO,
                        new BigDecimal("10"), "aberta", null), traction);
    }

    private static final class FakeProfileRepository implements ProfileRepository {
        private StartupProfileResponse startup;
        private StartupProfileRequest savedStartupRequest;
        private UUID savedStartupUserId;
        private int startupSaveCount;
        private InvestorProfileRequest savedInvestorRequest;
        private UUID savedInvestorUserId;
        private int investorSaveCount;

        @Override public boolean profileExists(UUID userId, String type) {
            return "startup".equalsIgnoreCase(type) ? savedStartupRequest != null
                    : savedInvestorRequest != null;
        }
        @Override public List<SegmentResponse> listSegments() { return List.of(); }
        @Override public StartupProfileResponse saveStartup(UUID userId, StartupProfileRequest request) {
            savedStartupUserId = userId;
            savedStartupRequest = request;
            startupSaveCount++;
            return startup;
        }
        @Override public Optional<StartupProfileResponse> findStartup(UUID userId) {
            return Optional.ofNullable(startup);
        }
        @Override public Optional<StartupDetailsResponse> findStartupDetails(UUID userId) {
            return Optional.empty();
        }
        @Override public void deleteStartup(UUID userId) {
            startup = null;
            savedStartupRequest = null;
        }
        @Override public InvestorProfileResponse saveInvestor(UUID userId, InvestorProfileRequest request) {
            savedInvestorUserId = userId;
            savedInvestorRequest = request;
            investorSaveCount++;
            return null;
        }
        @Override public Optional<InvestorProfileResponse> findInvestor(UUID userId) { return Optional.empty(); }
        @Override public Optional<InvestorDetailsResponse> findInvestorDetails(UUID userId) { return Optional.empty(); }
        @Override public void deleteInvestor(UUID userId) {}
        @Override public List<OpenRoundResponse> listOpenRounds() { return List.of(); }
    }

    private static final class StartupAuthRepository implements AuthRepository {
        private AuthUser user;

        private StartupAuthRepository(UUID userId) {
            this(userId, "teste@altura.local");
        }

        private StartupAuthRepository(UUID userId, String email) {
            user = new AuthUser(userId, email, "hash", "Responsável", "startup", true);
            this(userId, "startup");
        }

        private StartupAuthRepository(UUID userId, String type) {
            user = new AuthUser(userId, "teste@altura.local", "hash", "Responsável", type, true);
        }

        @Override public Optional<AuthUser> findById(UUID id) { return Optional.ofNullable(user); }
        @Override public Optional<AuthUser> findByEmail(String email) { return Optional.ofNullable(user); }
        @Override public AuthUser save(AuthUser value) { user = value; return value; }
        @Override public void updateName(UUID id, String name) {}
        @Override public void saveRefreshToken(UUID userId, String tokenHash, Instant expiresAt) {}
        @Override public Optional<UUID> consumeRefreshToken(String tokenHash, Instant now) { return Optional.empty(); }
        @Override public void revokeRefreshToken(String tokenHash, Instant now) {}
    }
}
