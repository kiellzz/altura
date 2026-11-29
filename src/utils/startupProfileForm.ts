import { z } from 'zod'
import { estadosBrasil } from '../data/perfil'
import type { StartupPerfilData, StartupPerfilInput } from '../lib/perfilApi'
import { criarTracaoInicial, startupTractionSchema, temSinalTracao, type StartupTractionValues } from '../components/TractionFields'
import { mesAtual } from './datas'
import { mascararCnpj, somenteDigitos, validarCnpj } from './documentos'
import { validarUrlLinkedin, validarUrlWeb, validarUrlYoutube } from './videos'

export const identitySchema = z.object({
  nomeResponsavel: z.string().trim().min(2, 'Informe o nome do responsável.').max(100, 'Use no máximo 100 caracteres.'),
  nomeStartup: z.string().trim().min(2, 'Informe o nome da startup.').max(100, 'Use no máximo 100 caracteres.'),
  cnpj: z.string().refine(validarCnpj, 'Informe um CNPJ válido.'),
  dataFundacao: z.string().regex(/^\d{4}-\d{2}$/, 'Informe mês e ano de fundação.').refine((value) => value <= mesAtual(), 'A data de fundação não pode ser futura.'),
})

export const businessSchema = z.object({
  segmentoId: z.coerce.number().int().positive('Escolha um segmento.'),
  descricao: z.string().trim().min(10, 'Descreva a startup em pelo menos 10 caracteres.').max(500, 'Use no máximo 500 caracteres.'),
  cidade: z.string().trim().min(2, 'Informe a cidade.').max(100, 'Use no máximo 100 caracteres.'),
  estado: z.enum(estadosBrasil, { message: 'Selecione o estado.' }),
})

export const complementsSchema = z.object({
  segmentosSecundarios: z.array(z.number()),
  videoPitchUrl: z.string().trim().max(500).refine((value) => value === '' || validarUrlYoutube(value), 'Informe uma URL válida do YouTube.'),
  siteUrl: z.string().trim().max(500).refine((value) => value === '' || validarUrlWeb(value), 'Informe uma URL válida.'),
  linkedinUrl: z.string().trim().max(500).refine((value) => value === '' || validarUrlLinkedin(value), 'Informe uma URL válida do LinkedIn.'),
  localizacao: z.string().trim().max(120, 'Use no máximo 120 caracteres.'),
})

const roundSchema = z.object({
  valorAlvo: z.coerce.number().positive('Informe uma meta de captação válida.'),
  valorCaptado: z.coerce.number().min(0, 'Informe um valor captado válido.'),
  percentualEquityOferecido: z.coerce.number().min(.1, 'Informe o equity oferecido (mínimo de 0,1%).').max(49.9, 'O equity não pode ultrapassar 49,9%.'),
  status: z.enum(['aberta', 'encerrada'], { message: 'Selecione o status da rodada.' }),
  dataFim: z.string(),
})

export const startupSchema = identitySchema.and(businessSchema).and(complementsSchema).and(roundSchema).and(startupTractionSchema)
  .superRefine((data, context) => {
    if (!temSinalTracao(data)) {
      context.addIssue({ code: 'custom', path: ['clientesAtivos'], message: 'Informe pelo menos um indicador positivo de tração.' })
    }
    if (data.evidenciaTracao.trim().length < 20) {
      context.addIssue({ code: 'custom', path: ['evidenciaTracao'], message: 'Descreva a evidência em pelo menos 20 caracteres.' })
    }
  })

export interface StartupValues extends StartupTractionValues {
  nomeResponsavel: string
  nomeStartup: string
  cnpj: string
  dataFundacao: string
  imagemPerfil: string
  segmentoId: number
  descricao: string
  cidade: string
  estado: string
  latitude: number | null
  longitude: number | null
  segmentosSecundarios: number[]
  videoPitchUrl: string
  siteUrl: string
  linkedinUrl: string
  localizacao: string
  valorAlvo: string
  valorCaptado: string
  percentualEquityOferecido: string
  status: string
  dataFim: string
}

export function startupFormValues(nomeResponsavel: string, profile?: StartupPerfilData): StartupValues {
  return {
    ...criarTracaoInicial(),
    nomeResponsavel: profile?.nomeResponsavel || nomeResponsavel,
    nomeStartup: profile?.nomeStartup ?? '',
    cnpj: mascararCnpj(profile?.cnpj ?? ''),
    dataFundacao: profile?.dataFundacao?.slice(0, 7) ?? '',
    imagemPerfil: profile?.imagemPerfil ?? '',
    segmentoId: profile?.segmentoId ?? 0,
    descricao: profile?.descricao ?? '',
    cidade: profile?.cidade ?? '',
    estado: profile?.estado ?? '',
    latitude: profile?.latitude ?? null,
    longitude: profile?.longitude ?? null,
    segmentosSecundarios: profile?.segmentosSecundarios ?? [],
    videoPitchUrl: profile?.videoPitchUrl ?? '',
    siteUrl: profile?.siteUrl ?? '',
    linkedinUrl: profile?.linkedinUrl ?? '',
    localizacao: profile?.localizacao ?? '',
    valorAlvo: profile?.rodada?.valorAlvo.toString() ?? '',
    valorCaptado: profile?.rodada?.valorCaptado.toString() ?? '',
    percentualEquityOferecido: profile?.rodada?.percentualEquityOferecido.toString() ?? '',
    status: profile?.rodada?.status ?? '',
    dataFim: profile?.rodada?.dataFim ?? '',
    ...(profile?.tracao && {
      mesReferencia: profile.tracao.mesReferencia,
      receitaMensal: profile.tracao.receitaMensal?.toString() ?? '',
      mrr: profile.tracao.mrr?.toString() ?? '',
      clientesAtivos: profile.tracao.clientesAtivos?.toString() ?? '',
      pilotosAtivos: profile.tracao.pilotosAtivos?.toString() ?? '',
      crescimentoMensal: profile.tracao.crescimentoMensal?.toString() ?? '',
      evidenciaTracao: profile.tracao.evidenciaTracao,
    }),
  }
}

export function startupProfileInput(userId: string, values: StartupValues, data: z.output<typeof startupSchema>): StartupPerfilInput {
  const numberOrNull = (value: string | number) => value === '' ? null : Number(value)
  return {
    usuarioId: userId,
    nomeResponsavel: data.nomeResponsavel,
    nomeStartup: data.nomeStartup,
    cnpj: somenteDigitos(data.cnpj),
    fase: 'Tração',
    segmentoId: data.segmentoId,
    segmentosSecundarios: data.segmentosSecundarios.filter((id) => id !== data.segmentoId),
    descricao: data.descricao,
    videoPitchUrl: data.videoPitchUrl || null,
    dataFundacao: `${data.dataFundacao}-01`,
    siteUrl: data.siteUrl || null,
    linkedinUrl: data.linkedinUrl || null,
    localizacao: data.localizacao || null,
    cidade: data.cidade,
    estado: data.estado,
    latitude: values.latitude,
    longitude: values.longitude,
    imagemPerfil: values.imagemPerfil || null,
    rodada: {
      valorAlvo: data.valorAlvo,
      valorCaptado: data.valorCaptado,
      percentualEquityOferecido: data.percentualEquityOferecido,
      status: data.status,
      dataFim: data.dataFim || null,
    },
    tracao: {
      mesReferencia: data.mesReferencia,
      receitaMensal: numberOrNull(data.receitaMensal),
      mrr: numberOrNull(data.mrr),
      clientesAtivos: numberOrNull(data.clientesAtivos),
      pilotosAtivos: numberOrNull(data.pilotosAtivos),
      crescimentoMensal: numberOrNull(data.crescimentoMensal),
      evidenciaTracao: data.evidenciaTracao,
    },
  }
}
