export type FormatoNumero = 'moeda' | 'percentual' | 'inteiro'

export function interpretarNumero(digitado: string, formato: FormatoNumero) {
  let texto = digitado.trim().replace(/^−/, '-')
  if (formato === 'moeda') texto = texto.replace(/^([+-]?)\s*R\$\s*/i, '$1')
  if (formato === 'percentual') texto = texto.replace(/\s*%$/, '')
  if (/\s/.test(texto)) {
    if (!/^[+-]?\d{1,3}(?:\s+\d{3})+(?:[,.]\d+)?$/.test(texto)) return null
    texto = texto.replace(/\s+/g, '')
  }
  if (!/^[+-]?[\d.,]*$/.test(texto)) return null

  const decimalBrasileiro = /^([+-]?)(\d*|[1-9]\d{0,2}(?:\.\d{3})+),(\d*)$/.exec(texto)
  if (decimalBrasileiro) {
    const [, sinal, parteInteira, decimais] = decimalBrasileiro
    if (parteInteira || decimais) {
      return { texto, valor: sinal + (parteInteira.replace(/\./g, '') || '0') + (decimais ? '.' + decimais : '') }
    }
  }

  if (formato !== 'percentual' && /^[+-]?[1-9]\d{0,2}(?:\.\d{3})+$/.test(texto)) {
    return { texto, valor: texto.replace(/\./g, '') }
  }

  if (formato === 'moeda' && /^[+-]?[1-9]\d{0,2}(?:,\d{3})+\.\d+$/.test(texto)) {
    return { texto, valor: texto.replace(/,/g, '') }
  }

  return { texto, valor: texto }
}

export function formatarNumeroSalvo(valor: string, formato: FormatoNumero, editando = false) {
  const partes = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(valor)
  if (!partes) return valor
  const [, sinal, parteInteira, decimais = ''] = partes
  if (!parteInteira && !decimais) return valor

  const digitos = (parteInteira || '0').replace(/^0+(?=\d)/, '')
  const inteiro = editando ? digitos : digitos.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const fracao = !editando && formato === 'moeda' ? decimais.padEnd(2, '0') : decimais
  return (sinal === '-' ? sinal : '') + inteiro + (fracao ? ',' + fracao : '')
}
