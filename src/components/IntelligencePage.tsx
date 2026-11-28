import { AlertCircle, ArrowLeft, FlaskConical, RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/useAuth'
import { ApiError } from '../lib/api'
import { traduzirErroApi } from '../lib/apiErrors'
import {
  carregarContextoIntelligence,
  carregarRelatorioIntelligence,
  gerarAnaliseIntelligence,
  type IntelligenceContextData,
  type IntelligenceReportData,
  type QuestionnaireData,
} from '../lib/intelligenceApi'
import { Brand } from './Brand'
import { DashboardNavMenu } from './DashboardNavMenu'
import { IntelligenceArt } from './IntelligenceArt'
import { IntelligenceReport } from './IntelligenceReport'
import { IntelligenceWizard, createDraft, type IntelligenceDraft } from './IntelligenceWizard'
import { ThemeToggle } from './ThemeToggle'
import './IntelligencePage.css'

const preliminary = 'Análise preliminar assistida por IA. Os resultados são estimados e podem conter imprecisões.'

let pendingDraft: {
  startupId: string
  reportId: number | undefined
  draft: IntelligenceDraft
  step: number
  example: boolean
  open: boolean
} | null = null

export function IntelligencePage({ onBack }: { onBack: () => void }) {
  const { usuario } = useAuth()
  if (usuario?.tipo !== 'startup') {
    return (
      <main id="conteudo" className="dashboard-shell intelligence-shell">
        <div className="dashboard-content intelligence-content">
          <section className="intel-state">
            <IntelligenceArt name="core" size={56} />
            <h1>Área exclusiva para startups</h1>
            <p>A Altura Intelligence está disponível para perfis autorizados de startups.</p>
            <button className="button button-outline" type="button" onClick={onBack}><ArrowLeft size={17} aria-hidden="true" />Voltar ao painel</button>
          </section>
        </div>
      </main>
    )
  }
  return <IntelligenceWorkspace key={usuario.id} startupId={usuario.id} demo={usuario.demo} onBack={onBack} />
}

function IntelligenceWorkspace({ startupId, demo, onBack }: { startupId: string; demo: boolean; onBack: () => void }) {
  const [context, setContext] = useState<IntelligenceContextData | null>(null)
  const [report, setReport] = useState<IntelligenceReportData | null>(null)
  const [draft, setDraft] = useState<IntelligenceDraft>(() => createDraft())
  const [savedDraft, setSavedDraft] = useState<IntelligenceDraft | null>(null)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [step, setStep] = useState(1)
  const [example, setExample] = useState(false)
  const [exampleReportId, setExampleReportId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [analyzing, setAnalyzing] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [analysisError, setAnalysisError] = useState<{ message: string; fields?: Record<string, string> } | null>(null)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const processingHeading = useRef<HTMLHeadingElement>(null)
  const reportHeading = useRef<HTMLHeadingElement>(null)
  const focusReport = useRef(false)
  const generating = useRef(false)
  const dirty = useRef(false)

  useEffect(() => {
    let active = true
    Promise.all([carregarContextoIntelligence(), carregarRelatorioIntelligence()])
      .then(([ctx, previous]) => {
        if (!active) return
        const questionnaire = previous?.questionarioUtilizado ?? ctx.ultimoQuestionario
        const initial = createDraft(questionnaire)
        const resume = pendingDraft?.startupId === startupId && pendingDraft.reportId === previous?.id ? pendingDraft : null
        dirty.current = Boolean(resume)
        setContext(ctx)
        setReport(previous)
        setDraft(resume?.draft ?? initial)
        setStep(resume?.step ?? 1)
        setExample(resume?.example ?? false)
        setSavedDraft(questionnaire ? initial : null)
        setWizardOpen(!previous || Boolean(resume?.open))
      })
      .catch((error: unknown) => {
        if (active) setLoadError(traduzirErroApi(error))
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [loadAttempt, startupId])

  useEffect(() => {
    if (dirty.current && context) {
      pendingDraft = { startupId, reportId: report?.id, draft, step, example, open: wizardOpen }
    }
  }, [context, draft, example, report?.id, startupId, step, wizardOpen])

  useEffect(() => {
    if (analyzing) processingHeading.current?.focus()
    else if (!wizardOpen && focusReport.current) {
      focusReport.current = false
      reportHeading.current?.focus()
    }
  }, [analyzing, wizardOpen])

  const generate = async (questionnaire: QuestionnaireData) => {
    if (generating.current) return
    generating.current = true
    setAnalysisError(null)
    setAnalyzing(true)
    try {
      const result = await gerarAnaliseIntelligence(questionnaire)
      const saved = createDraft(result.questionarioUtilizado ?? questionnaire)
      dirty.current = false
      if (pendingDraft?.startupId === startupId) pendingDraft = null
      setReport(result)
      setDraft(saved)
      setSavedDraft(saved)
      setExampleReportId(example ? result.id : null)
      focusReport.current = true
      setWizardOpen(false)
    } catch (error) {
      setAnalysisError({
        message: error instanceof TypeError ? 'Falha de conexão ao gerar o diagnóstico. Tente novamente.' : traduzirErroApi(error),
        fields: error instanceof ApiError ? error.fields : undefined,
      })
    } finally {
      generating.current = false
      setAnalyzing(false)
    }
  }

  const openWizard = () => {
    if (!dirty.current) setStep(1)
    setWizardOpen(true)
  }

  return (
    <main id="conteudo" className="dashboard-shell intelligence-shell">
      <header className="dashboard-header intel-nav">
        <div className="dashboard-header-content">
          <div className="dashboard-brand"><DashboardNavMenu /><Brand /></div>
          <div className="dashboard-actions">
            <ThemeToggle />
            <button className="button button-ghost button-compact" type="button" onClick={onBack}>
              <ArrowLeft size={17} aria-hidden="true" />Painel
            </button>
          </div>
        </div>
      </header>
      <div className="dashboard-content intelligence-content">
        <header className="intel-hero">
          <IntelligenceArt name="intelligence" size={66} className="intel-hero-art" />
          <div>
            <div className="intel-hero-title"><h1>Altura Intelligence</h1><span className="intel-beta">BETA</span></div>
            <p>Diagnóstico financeiro e estratégico para sua startup.</p>
          </div>
          {demo && <span className="intel-demo"><FlaskConical size={14} aria-hidden="true" />Conta de demonstração</span>}
        </header>

        {loading ? (
          <section className="intel-state" role="status">
            <IntelligenceArt name="intelligence" size={60} />
            <h2>Carregando dados da sua startup</h2>
            <div className="intel-indeterminate" aria-hidden="true"><span /></div>
          </section>
        ) : loadError ? (
          <section className="intel-state">
            <IntelligenceArt name="core" size={60} />
            <h2>Não foi possível abrir a Intelligence</h2>
            <p role="alert">{loadError}</p>
            <button className="button intel-primary" type="button" onClick={() => {
              setLoadError('')
              setLoading(true)
              setLoadAttempt((attempt) => attempt + 1)
            }}><RefreshCw size={16} aria-hidden="true" />Tentar novamente</button>
          </section>
        ) : analyzing ? (
          <section className="intel-state intel-processing" aria-labelledby="intel-processing-title">
            <IntelligenceArt name="core" size={90} className="intel-pulse" />
            <h2 id="intel-processing-title" tabIndex={-1} ref={processingHeading}>Analisando os dados da sua startup</h2>
            <p>A Altura Intelligence está preparando o diagnóstico com os dados do perfil e do questionário.</p>
            <div className="intel-indeterminate" role="progressbar" aria-label="Diagnóstico em processamento"><span /></div>
          </section>
        ) : wizardOpen && context ? (
          <>
            <IntelligenceWizard
              context={context}
              draft={draft}
              savedDraft={savedDraft}
              step={step}
              example={example}
              analysisError={analysisError}
              onStep={setStep}
              onDraft={(updated) => {
                dirty.current = true
                setDraft(updated)
              }}
              onExample={() => setExample(true)}
              onClearError={() => setAnalysisError(null)}
              onGenerate={(payload) => void generate(payload)}
              onReport={report ? () => {
                focusReport.current = true
                setWizardOpen(false)
              } : undefined}
            />
            <p className="intel-preliminary"><AlertCircle size={15} aria-hidden="true" />{preliminary}</p>
          </>
        ) : report ? (
          <IntelligenceReport report={report} context={context} example={report.id === exampleReportId} titleRef={reportHeading} onUpdate={openWizard} />
        ) : null}
      </div>
    </main>
  )
}
