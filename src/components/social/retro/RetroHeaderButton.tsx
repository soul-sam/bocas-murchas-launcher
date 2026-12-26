import * as React from 'react'
import { Loader2, Radio, Sparkles } from 'lucide-react'
import { Hint } from '@/components/ui/tooltip'
import { retro } from '@/lib/api-retro'
import { useAuth } from '@/lib/auth-context'
import { useOverlays } from '@/lib/overlay-context'
import { rejoinLive, setLive, useRetroLive } from '@/lib/retro-live'
import { isRetroSeason, retroSeenKey } from '@/lib/retro-season'
import { cn } from '@/lib/utils'

/**
 * O convite da retrospectiva no cabeçalho do chat.
 *
 * - Dezembro: a pílula "Retrospectiva 2026" brilhando, com bolinha até a
 *   pessoa abrir uma vez. Na virada do ano some sozinha (lib/retro-season).
 * - Apresentação no ar: vira "AO VIVO" pra quem saiu poder voltar — esse vale
 *   fora de dezembro também, se alguém lançar.
 * - Admin: o botão de lançar pro grupo. Dois cliques (o primeiro arma, o
 *   segundo lança) porque abre um modal na tela de todo mundo.
 */
export function RetroHeaderButton() {
  const { openWrapped } = useOverlays()
  const { token, user } = useAuth()
  const { live, dismissed } = useRetroLive()

  const [now, setNow] = React.useState(() => new Date())
  const year = now.getFullYear()
  const season = isRetroSeason(now)

  // Relógio de minuto em minuto: a pílula some na virada sem precisar reabrir.
  React.useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const [seen, setSeen] = React.useState(() => readSeen(year))
  React.useEffect(() => {
    setSeen(readSeen(year))
    const refresh = (): void => setSeen(readSeen(year))
    window.addEventListener('bocas:retro-vista', refresh)
    return () => window.removeEventListener('bocas:retro-vista', refresh)
  }, [year])

  const [armed, setArmed] = React.useState(false)
  const [launching, setLaunching] = React.useState(false)
  const [launchError, setLaunchError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!armed) return
    const timer = window.setTimeout(() => setArmed(false), 4_000)
    return () => window.clearTimeout(timer)
  }, [armed])

  const launch = (): void => {
    if (!token || launching) return
    if (!armed) {
      setArmed(true)
      setLaunchError(null)
      return
    }
    setArmed(false)
    setLaunching(true)
    retro
      .startLive(token, year)
      .then((state) => {
        setLive(state)
        rejoinLive()
      })
      .catch((err: unknown) => setLaunchError(err instanceof Error ? err.message : 'Não deu pra lançar'))
      .finally(() => setLaunching(false))
  }

  const isAdmin = user?.role === 'admin'

  if (live.active) {
    return (
      <>
        <Hint
          label="Retrospectiva ao vivo"
          description={`${live.by.displayName} está apresentando a retrospectiva do grupo.`}
          side="bottom"
        >
          <button
            type="button"
            onClick={rejoinLive}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-destructive/60 bg-destructive/10 px-2.5 py-1 text-[11.5px] font-medium text-foreground transition-colors hover:bg-destructive/20',
              !dismissed && 'opacity-70'
            )}
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-destructive" />
            AO VIVO
            <span className="max-sm:hidden">· {dismissed ? 'voltar' : 'retrospectiva'}</span>
          </button>
        </Hint>
        <span className="mx-1 h-4 w-px shrink-0 bg-surface-raised" />
      </>
    )
  }

  if (!season) return null

  return (
    <>
      <Hint
        label={`Retrospectiva ${year}`}
        description="O seu ano no grupo: horas de call, a palavra que é sua, o seu horário nobre, o seu arquétipo — e o ano de todo mundo no fim."
        side="bottom"
      >
        <button
          type="button"
          onClick={() => openWrapped(year)}
          aria-label={`Abrir a retrospectiva ${year}`}
          className="retro-shimmer retro-glow relative inline-flex shrink-0 items-center gap-1.5 rounded-full border border-acid/50 px-2.5 py-1 text-[11.5px] font-medium text-foreground transition-transform hover:scale-[1.03] active:scale-[0.98]"
        >
          <Sparkles className="h-3.5 w-3.5 text-acid" />
          <span className="max-sm:hidden">Retrospectiva {year}</span>
          {!seen && (
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-burn ring-2 ring-void" />
          )}
        </button>
      </Hint>

      {isAdmin && (
        <Hint
          label={launchError ?? (armed ? 'Clica de novo pra lançar' : 'Lançar pro grupo')}
          description={
            launchError
              ? 'Tenta de novo em alguns segundos.'
              : 'Abre a retrospectiva do grupo na tela de todo mundo que está com o Murchas aberto, e você passa os slides.'
          }
          side="bottom"
        >
          <button
            type="button"
            onClick={launch}
            disabled={launching}
            aria-label="Lançar a retrospectiva pro grupo"
            className={cn(
              'ml-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1 text-[11.5px] font-medium transition-colors disabled:opacity-60',
              armed
                ? 'border-burn bg-burn/15 text-burn'
                : launchError
                  ? 'border-destructive/60 text-destructive'
                  : 'border-line text-muted-foreground hover:border-burn/60 hover:text-foreground'
            )}
          >
            {launching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Radio className="h-3.5 w-3.5" />}
            <span className="max-sm:hidden">
              {launching ? 'Preparando…' : armed ? 'Confirmar' : 'Lançar'}
            </span>
          </button>
        </Hint>
      )}

      <span className="mx-1 h-4 w-px shrink-0 bg-surface-raised" />
    </>
  )
}

function readSeen(year: number): boolean {
  try {
    return localStorage.getItem(retroSeenKey(year)) === '1'
  } catch {
    return true
  }
}
