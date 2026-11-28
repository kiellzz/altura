import { apiRequest } from './api'

export interface DemoResetData {
  conexoesRemovidas: number
  mensagem: string
}

export function resetarDemo() {
  return apiRequest<DemoResetData>('/demo/reset', { method: 'POST' })
}
