import { estadosBrasil, nomesEstadosBrasil, type EstadoBrasil } from '../data/perfil'

interface ReverseGeocodeAddress {
  municipality?: string
  city?: string
  town?: string
  village?: string
  state?: string
  state_code?: string
  country_code?: string
  'ISO3166-2-lvl4'?: string
}

interface ReverseGeocodeResponse {
  address?: ReverseGeocodeAddress
  addresstype?: string
  category?: string
  place_rank?: number | string
  type?: string
  name?: string
}

interface LocalizacaoIdentificada {
  cidade: string | null
  estado: EstadoBrasil | null
}

export type EstadoIdentificacaoLocalizacao = 'idle' | 'loading' | 'success' | 'partial' | 'error'

function limparNome(value: unknown) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').normalize('NFC') : ''
}

function normalizarNomeEstado(value: unknown) {
  return limparNome(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/^estado (?:de|do|da) /, '')
}

function estadoBrasileiro(address?: ReverseGeocodeAddress) {
  for (const value of [address?.['ISO3166-2-lvl4'], address?.state_code]) {
    const code = limparNome(value).toUpperCase().replace(/^BR-/, '')
    const estado = estadosBrasil.find((sigla) => sigla === code)
    if (estado) return estado
  }

  const nome = normalizarNomeEstado(address?.state)
  return estadosBrasil.find((sigla) => normalizarNomeEstado(nomesEstadosBrasil[sigla]) === nome || sigla.toLowerCase() === nome) ?? null
}

async function consultarEndereco(latitude: number, longitude: number, signal?: AbortSignal): Promise<ReverseGeocodeResponse> {
  const url = new URL('https://nominatim.openstreetmap.org/reverse')
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('lat', String(latitude))
  url.searchParams.set('lon', String(longitude))
  url.searchParams.set('zoom', '10')
  url.searchParams.set('accept-language', 'pt-BR')

  const response = await fetch(url, signal ? { signal, cache: 'no-store' } : undefined)
  if (!response.ok) throw new Error('Não foi possível consultar a cidade.')
  return await response.json() as ReverseGeocodeResponse
}

export async function buscarLocalizacaoPorCoordenadas(latitude: number, longitude: number): Promise<LocalizacaoIdentificada> {
  const { address } = await consultarEndereco(latitude, longitude)
  return {
    cidade: [address?.city, address?.town, address?.village, address?.municipality].map(limparNome).find(Boolean) ?? null,
    estado: estadoBrasileiro(address),
  }
}

export async function buscarMunicipioPorCoordenadas(latitude: number, longitude: number, signal: AbortSignal): Promise<LocalizacaoIdentificada> {
  const { address, addresstype, category, name, place_rank, type } = await consultarEndereco(Number(latitude.toFixed(3)), Number(longitude.toFixed(3)), signal)
  if (address?.country_code && limparNome(address.country_code).toLowerCase() !== 'br') return { cidade: null, estado: null }

  const estado = estadoBrasileiro(address)
  // In Brazil, a Nominatim administrative boundary at rank 16 represents a municipality.
  const limiteMunicipal = estado !== null && category === 'boundary' && type === 'administrative' && Number(place_rank) === 16
  const nomeDoLocal = limiteMunicipal || addresstype === 'municipality' || addresstype === 'city' ? name : undefined
  const cidade = [address?.municipality, limiteMunicipal ? nomeDoLocal : undefined, address?.city, nomeDoLocal].map(limparNome)
    .find((nome) => nome.length >= 2 && nome.length <= 100) ?? null
  return { cidade, estado }
}
