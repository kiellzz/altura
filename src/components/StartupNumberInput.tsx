import { useState, type InputHTMLAttributes } from 'react'
import { formatarNumeroSalvo, interpretarNumero, type FormatoNumero } from '../utils/numerosPtBr'

interface StartupNumberInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange' | 'inputMode'> {
  value: string
  onValueChange: (value: string) => void
  formato: FormatoNumero
  localizado: boolean
}

export function StartupNumberInput({ value, onValueChange, formato, localizado, min, max, step, placeholder, ...props }: StartupNumberInputProps) {
  const [rascunho, setRascunho] = useState<string | null>(null)

  if (!localizado) {
    return <input {...props} type="number" inputMode="decimal" min={min} max={max} step={step} placeholder={placeholder}
      value={value} onChange={(event) => onValueChange(event.target.value)} />
  }

  const signed = min !== undefined && Number(min) < 0
  return (
    <div className="startup-number-input">
      {formato === 'moeda' && <span className="startup-number-prefix" aria-hidden="true">R$</span>}
      <input {...props}
        type="text"
        inputMode={formato === 'inteiro' ? 'numeric' : signed ? 'text' : 'decimal'}
        placeholder={placeholder}
        value={rascunho ?? formatarNumeroSalvo(value, formato)}
        onFocus={() => setRascunho(formatarNumeroSalvo(value, formato, true))}
        onBlur={() => setRascunho(null)}
        onChange={(event) => {
          const numero = interpretarNumero(event.target.value, formato)
          if (!numero) return
          setRascunho(numero.texto)
          onValueChange(numero.valor)
        }}
      />
      {formato === 'percentual' && <span className="startup-number-suffix" aria-hidden="true">%</span>}
    </div>
  )
}
