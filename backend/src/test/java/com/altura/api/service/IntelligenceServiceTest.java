package com.altura.api.service;

import com.altura.api.dto.IntelligenceDto.CompetitiveIntelligence;
import com.altura.api.dto.IntelligenceDto.CompetitorToWatch;
import com.altura.api.dto.IntelligenceDto.IntelligenceReportResponse;
import com.altura.api.dto.IntelligenceDto.QuestionnaireData;
import com.altura.api.dto.StartupProfileResponse;
import com.altura.api.repository.AuthRepository;
import com.altura.api.repository.AuthRepository.AuthUser;
import com.altura.api.repository.IntelligenceRepository;
import com.altura.api.repository.ProfileRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class IntelligenceServiceTest {
    private static final String LEGACY_COMPETITIVE_JSON = """
            {
              "contextualizacaoNicho": "Mercado de gestão de frotas.",
              "concorrentesIdentificados": ["Telemetria veicular"],
              "notaConcorrentesFontes": "Análise preliminar.",
              "potenciaisVantagensCompetitivas": [],
              "riscosMercado": [],
              "oportunidadesPosicionamento": []
            }
            """;

    private final UUID userId = UUID.randomUUID();
    private final ObjectMapper mapper = new ObjectMapper();
    private final GeminiClient gemini = mock(GeminiClient.class);
    private final QuestionnaireData questionnaire = new QuestionnaireData(
            BigDecimal.valueOf(2000), BigDecimal.valueOf(10000), null, null, null,
            "estavel", "retencao_clientes", "Gestão de frotas", "Transportadoras brasileiras", null);
    private IntelligenceService service;

    @BeforeEach
    void setUp() {
        AuthRepository auth = mock(AuthRepository.class);
        ProfileRepository profiles = mock(ProfileRepository.class);
        IntelligenceRepository reports = mock(IntelligenceRepository.class);
        var profile = new StartupProfileResponse(
                "Fundador", "Startup analisada", "12345678000199", "Tração", 1L,
                "Plataforma para transportadoras.", null, null, null, null, null, null,
                null, null, null, List.of(), null, null, null);
        when(auth.findById(userId)).thenReturn(Optional.of(new AuthUser(userId, "", "", "Fundador", "startup", true)));
        when(profiles.findStartup(userId)).thenReturn(Optional.of(profile));
        when(reports.saveReport(eq(userId), any(), eq(questionnaire)))
                .thenAnswer(invocation -> invocation.getArgument(1));
        service = new IntelligenceService(auth, profiles, reports, new FinancialCalculator(), gemini, mapper);
    }

    @Test
    void preservesLegacyCompetitiveDataWithoutSerializingAnEmptyRadar() throws Exception {
        CompetitiveIntelligence legacy = mapper.readValue(LEGACY_COMPETITIVE_JSON, CompetitiveIntelligence.class);

        assertEquals(List.of("Telemetria veicular"), legacy.concorrentesIdentificados());
        assertFalse(mapper.valueToTree(legacy).has("concorrentesParaAcompanhar"));
    }

    @Test
    void storesOnlyValidDistinctShortlistEntriesAndKeepsTheExistingAnalysis() throws Exception {
        IntelligenceReportResponse report = generate("""
                [
                  {"nome":" startup analisada ","descricao":"Gestão de frotas."},
                  {"nome":"Geotab","descricao":" Telemetria   para frotas. "},
                  {"nome":"geotab","descricao":"Telemetria."},
                  {"nome":"Inválida","descricao":"Veja https://example.com"},
                  {"nome":"Sem descrição","descricao":24},
                  {"nome":"Inválida","descricao":"Preço de R$ 10."},
                  {"nome":"Samsara","descricao":"Plataforma para operações de frotas."},
                  {"nome":"Cobli","descricao":"Tecnologia para gestão de frotas."},
                  {"nome":"Omnilink","descricao":"Rastreamento veicular."},
                  {"nome":"Trimble","descricao":"Soluções digitais para transporte."},
                  {"nome":"Webfleet","descricao":"Telemática para frotas."}
                ]
                """);

        var competition = report.inteligenciaCompetitiva();
        assertEquals(List.of("Telemetria veicular"), competition.concorrentesIdentificados());
        assertEquals(List.of("Geotab", "Samsara", "Cobli", "Omnilink", "Trimble"),
                competition.concorrentesParaAcompanhar().stream().map(CompetitorToWatch::nome).toList());
        assertEquals("Telemetria para frotas.", competition.concorrentesParaAcompanhar().get(0).descricao());
        assertEquals("Revisar o posicionamento", report.recomendacoes().get(0).titulo());
        assertEquals(competition, mapper.treeToValue(mapper.valueToTree(competition), CompetitiveIntelligence.class));
        verify(gemini).generateStructuredAnalysis(contains("sem pesquisa externa"));
    }

    @Test
    void storesAnExplicitEmptyListWhenTheFocusedRequestAlsoHasNoValidSuggestions() throws Exception {
        when(gemini.generateStructuredAnalysis(anyString(), anyMap()))
                .thenReturn("{\"concorrentesParaAcompanhar\":[]}");
        var competition = generate("{\"nome\":\"Geotab\"}").inteligenciaCompetitiva();

        assertEquals("Mercado de gestão de frotas.", competition.contextualizacaoNicho());
        assertTrue(competition.concorrentesParaAcompanhar().isEmpty());
        assertTrue(mapper.valueToTree(competition).path("concorrentesParaAcompanhar").isArray());
    }

    @Test
    void requestsASeparateStructuredRadarWhenTheMainResponseOmitsIt() throws Exception {
        when(gemini.generateStructuredAnalysis(contains("Público-alvo e região: Transportadoras brasileiras"), anyMap()))
                .thenReturn("""
                        {"concorrentesParaAcompanhar":[{"nome":"Cobli","descricao":"Gestão de frotas."}]}
                        """);

        var competition = generate(null).inteligenciaCompetitiva();

        assertEquals(List.of("Telemetria veicular"), competition.concorrentesIdentificados());
        assertEquals(List.of(new CompetitorToWatch("Cobli", "Gestão de frotas.")), competition.concorrentesParaAcompanhar());
        verify(gemini).generateStructuredAnalysis(anyString(), argThat(schema ->
                schema.get("required").equals(List.of("concorrentesParaAcompanhar"))
                        && ((Map<?, ?>) schema.get("properties")).containsKey("concorrentesParaAcompanhar")));
    }

    @Test
    void carriesValidCompetitorsThroughTheFinancialTextFallback() throws Exception {
        String rejected = response("""
                [{"nome":"Geotab","descricao":"Telemetria para frotas."}]
                """, "O mercado cresceu 8724 vezes.");
        String rejectedWithoutCompetitors = response(null, "O mercado cresceu 8724 vezes.");
        when(gemini.generateStructuredAnalysis(anyString())).thenReturn(rejected, rejectedWithoutCompetitors);

        var report = service.generateAnalysis(userId, questionnaire);

        assertTrue(report.inteligenciaCompetitiva().contextualizacaoNicho().contains("não passou na validação"));
        assertEquals("Validar os dados financeiros", report.recomendacoes().get(0).titulo());
        assertEquals(List.of(new CompetitorToWatch("Geotab", "Telemetria para frotas.")),
                report.inteligenciaCompetitiva().concorrentesParaAcompanhar());
        verify(gemini, never()).generateStructuredAnalysis(anyString(), anyMap());
    }

    @Test
    void acceptsASingleRelevantSuggestion() throws Exception {
        var competition = generate("""
                [{"nome":"Geotab","descricao":"Telemetria para frotas."}]
                """).inteligenciaCompetitiva();

        assertEquals(List.of(new CompetitorToWatch("Geotab", "Telemetria para frotas.")),
                competition.concorrentesParaAcompanhar());
    }

    private IntelligenceReportResponse generate(String shortlistJson) throws Exception {
        when(gemini.generateStructuredAnalysis(anyString())).thenReturn(response(shortlistJson, "Mercado de gestão de frotas."));
        return service.generateAnalysis(userId, questionnaire);
    }

    private String response(String shortlistJson, String context) throws Exception {
        var competitive = mapper.readValue(LEGACY_COMPETITIVE_JSON, ObjectNode.class);
        competitive.put("contextualizacaoNicho", context);
        if (shortlistJson != null) competitive.set("concorrentesParaAcompanhar", mapper.readTree(shortlistJson));
        var root = mapper.createObjectNode();
        root.set("inteligenciaCompetitiva", competitive);
        root.set("visaoGeral", mapper.readTree("""
                {"resumoExecutivo":"Resumo preliminar.","pontosFortes":[],"pontosAtencao":[],"limitacoesDados":[]}
                """));
        root.set("recomendacoes", mapper.readTree("""
                [{"prioridade":"Alta prioridade","titulo":"Revisar o posicionamento","descricao":"Revisar o público.","justificativaEDados":"Nicho informado."}]
                """));
        return root.toString();
    }
}
