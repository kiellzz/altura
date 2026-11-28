import { useCallback, useEffect, useRef, useState } from 'react'
import { carregarConexoes, type ConnectionData } from './connectionApi'
import { subscribeRealtime } from './realtime'

export type ConnectionCheck = 'loading' | 'ready' | 'error'
interface ConnectionSnapshot {
  userId?: string
  status: ConnectionCheck
  connections: ConnectionData[]
}

const initial: ConnectionSnapshot = { status: 'loading', connections: [] }

export function useProfileConnections(userId?: string) {
  const [snapshot, setSnapshot] = useState(initial)
  const requestId = useRef(0)

  const refresh = useCallback(async (showLoading = true) => {
    if (!userId) return
    const request = ++requestId.current
    if (showLoading) {
      setSnapshot((current) => ({
        userId, status: 'loading', connections: current.userId === userId ? current.connections : [],
      }))
    }
    try {
      const connections = await carregarConexoes()
      if (request === requestId.current) setSnapshot({ userId, status: 'ready', connections })
    } catch {
      if (request === requestId.current) setSnapshot((current) => ({ ...current, status: 'error' }))
    }
  }, [userId])

  useEffect(() => {
    if (!userId) return
    void refresh()
    const recheck = () => { void refresh() }
    const unsubscribe = subscribeRealtime((event) => {
      if (event.type === 'connection.changed' || event.type === 'connection.deleted') recheck()
    })
    window.addEventListener('focus', recheck)
    return () => {
      requestId.current++
      unsubscribe()
      window.removeEventListener('focus', recheck)
    }
  }, [refresh, userId])

  const update = (apply: (connections: ConnectionData[]) => ConnectionData[]) => {
    requestId.current++
    setSnapshot((current) => ({
      userId, status: 'ready', connections: apply(current.userId === userId ? current.connections : []),
    }))
    void refresh(false)
  }

  return {
    ...(snapshot.userId === userId ? snapshot : initial),
    refresh,
    saveConnection: (connection: ConnectionData) => update((current) => [connection, ...current.filter((item) => item.id !== connection.id)]),
    removeConnection: (id: number) => update((current) => current.filter((item) => item.id !== id)),
  }
}

export function findProfileConnection(connections: ConnectionData[], counterpartId: string, roundId?: number) {
  const matches = connections.filter((item) => item.contraparte.usuarioId === counterpartId)
  return matches.find((item) => item.status === 'aceito')
    ?? matches.find((item) => roundId === undefined || item.rodada.captacaoId === roundId)
}
