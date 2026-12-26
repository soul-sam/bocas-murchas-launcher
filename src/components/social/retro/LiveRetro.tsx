import * as React from 'react'
import { Loader2, Square } from 'lucide-react'
import { retro, type GroupWrapped } from '@/lib/api-retro'
import { useAuth } from '@/lib/auth-context'
import { dismissLive, setLive, useRetroLive } from '@/lib/retro-live'
import { useSocket } from '@/lib/socket-context'
import { RetroStage } from './RetroStage'
import { useGroupSlides } from './slides'

/**
 * RETROSPECTIVA AO VIVO — a apresentação do grupo, todo mundo no mesmo slide.
 *
 * Um admin lança (botão no cabeçalho do chat) e o servidor avisa todo launcher
 * aberto por `wrapped:live`. Aqui:
 *
 * - todo mundo abre o palco com os slides do GRUPO, no slide que o servidor
 *   mandou. Quem assiste não navega; pode sair (X) e voltar pelo "AO VIVO" do
 *   cabeçalho;
 * - quem é admin apresenta: setas, espaço e o clique no slide passam pra todo
 *   mundo, e "Encerrar" fecha a apresentação pra sala inteira.
 *
 * Quem abre o launcher no meio (ou reconecta) pergunta o estado ao servidor e
 * cai no slide certo.
 */
export function LiveRetro() {
  const { token, user } = useAuth()
  const { socket, connected } = useSocket()
  const { live, dismissed } = useRetroLive()

  const [group, setGroup] = React.useState<GroupWrapped | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  /** O slide que o apresentador acabou de pedir, antes do servidor confirmar. */
  const [pending, setPending] = React.useState<number | null>(null)
  const [stopping, setStopping] = React.useState(false)

  const presenter = user?.role === 'admin'
  const liveId = live.active ? live.id : null
  const liveYear = live.active ? live.year : null

  // Socket: cada troca de slide, lançamento e encerramento.
  React.useEffect(() => {
    if (!socket) return
    const handle = (next: unknown): void => {
      if (next && typeof next === 'object' && 'active' in next) setLive(next as Parameters<typeof setLive>[0])
    }
    socket.on('wrapped:live', handle)
    return () => {
      socket.off('wrapped:live', handle)
    }
  }, [socket])

  // Conectou (ou reconectou): pergunta se tem apresentação no ar.
  React.useEffect(() => {
    if (!connected || !token) return
    let alive = true
    retro
      .live(token)
      .then((state) => {
        if (alive) setLive(state)
      })
      .catch(() => {
        /* sem estado: segue como se não tivesse apresentação */
      })
    return () => {
      alive = false
    }
  }, [connected, token])

  // Um lançamento novo busca o ano do grupo (o servidor acabou de recalcular).
  React.useEffect(() => {
    if (!liveId || !liveYear || !token) {
      setGroup(null)
      return
    }
    let alive = true
    setLoading(true)
    setError(null)
    retro
      .wrapped(token, liveYear, 'grupo')
      .then((data) => {
        if (alive) setGroup(data?.kind === 'grupo' ? data : null)
      })
      .catch((err: unknown) => {
        if (alive) setError(err instanceof Error ? err.message : 'Não deu pra carregar a retrospectiva')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [liveId, liveYear, token])

  // O servidor confirmou (ou outro admin mexeu): vale o que veio dele.
  const serverIndex = live.active ? live.index : 0
  React.useEffect(() => {
    setPending(null)
  }, [serverIndex, liveId])

  const slides = useGroupSlides(group, liveYear ?? new Date().getFullYear(), {
    live: true,
    meId: user?.id
  })

  const goTo = React.useCallback(
    (next: number) => {
      if (!token) return
      setPending(next)
      retro.liveSlide(token, next).catch(() => setPending(null))
    },
    [token]
  )

  const stop = React.useCallback(() => {
    if (!token) return
    setStopping(true)
    retro
      .stopLive(token)
      .catch(() => {
        /* o servidor avisa pelo socket; se falhou, o botão volta */
      })
      .finally(() => setStopping(false))
  }, [token])

  if (!live.active || dismissed) return null

  const index = pending ?? live.index

  return (
    <RetroStage
      wide
      slides={slides}
      index={index}
      onIndex={presenter ? goTo : undefined}
      onClose={dismissLive}
      closeLabel={presenter ? 'Sair (a apresentação continua pra todo mundo)' : 'Sair da apresentação'}
      loading={loading}
      loadingText="Abrindo a retrospectiva do grupo…"
      error={error}
      badge={
        <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-destructive/50 bg-destructive/10 px-3 py-1 text-[11.5px] text-foreground">
          <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-destructive" />
          <span className="truncate">
            AO VIVO · {live.by.id === user?.id ? 'você está apresentando' : `${live.by.displayName} apresentando`}
          </span>
        </span>
      }
      footer={
        presenter ? (
          <button
            type="button"
            onClick={stop}
            disabled={stopping}
            className="inline-flex items-center gap-1.5 rounded-brutal border border-destructive/50 px-2 py-1 text-[11.5px] text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
          >
            {stopping ? <Loader2 className="h-3 w-3 animate-spin" /> : <Square className="h-3 w-3" />}
            Encerrar pra todos
          </button>
        ) : undefined
      }
    />
  )
}
