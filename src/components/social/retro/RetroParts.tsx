import * as React from 'react'
import { UserAvatar } from '@/components/ui/avatar'
import { resolveAssetUrl } from '@/lib/api'
import { MONTHS, WEEKDAYS_SHORT, heatLevel } from '@/lib/retro-season'
import { cn } from '@/lib/utils'

/**
 * As peças dos slides da retrospectiva.
 *
 * Cada slide é remontado ao entrar (a `key` é o id dele), então toda
 * animação aqui é de ENTRADA: o número sobe do zero, as barras crescem, o
 * mapa acende casa por casa. Com "reduzir movimento" ligado no sistema, tudo
 * já nasce no lugar (CSS em globals.css e o `useCountUp` abaixo).
 */

/** Atraso de animação inline, pro stagger. */
export function delay(ms: number): React.CSSProperties {
  return { ['--d' as string]: `${ms}ms` } as React.CSSProperties
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/** Conta de 0 até `target` com freio no fim (ease-out). */
export function useCountUp(target: number, duration = 1200, startDelay = 150): number {
  const [value, setValue] = React.useState(() => (prefersReducedMotion() ? target : 0))

  React.useEffect(() => {
    if (prefersReducedMotion() || !Number.isFinite(target)) {
      setValue(target)
      return
    }
    let frame = 0
    let start = 0
    const timer = window.setTimeout(() => {
      const tick = (now: number): void => {
        if (!start) start = now
        const t = Math.min(1, (now - start) / duration)
        const eased = 1 - Math.pow(1 - t, 3)
        setValue(target * eased)
        if (t < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }, startDelay)
    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [target, duration, startDelay])

  return value
}

export function CountUp({
  value,
  format,
  duration
}: {
  value: number
  format: (n: number) => string
  duration?: number
}) {
  const current = useCountUp(value, duration)
  return <>{format(current)}</>
}

/** O número grande do slide, subindo do zero. */
export function BigNumber({
  eyebrow,
  value,
  format,
  unit,
  note,
  tone = 'acid'
}: {
  eyebrow: string
  value: number
  format: (n: number) => string
  unit?: string
  note?: React.ReactNode
  tone?: 'acid' | 'burn'
}) {
  return (
    <div className="text-center">
      <p className="retro-in text-sm text-muted-foreground">{eyebrow}</p>
      <p
        className={cn(
          'retro-pop title-brutal mt-1 text-6xl leading-none tabular-nums',
          tone === 'burn' ? 'text-burn' : 'text-acid'
        )}
        style={delay(120)}
      >
        <CountUp value={value} format={format} />
      </p>
      {unit && (
        <p className="retro-in mt-2 text-sm text-foreground" style={delay(300)}>
          {unit}
        </p>
      )}
      {note && (
        <div className="retro-in mt-4 text-[11.5px] leading-relaxed text-muted-foreground" style={delay(900)}>
          {note}
        </div>
      )}
    </div>
  )
}

export function Tile({
  label,
  value,
  good,
  bad,
  index = 0
}: {
  label: string
  value: string
  good?: boolean
  bad?: boolean
  index?: number
}) {
  return (
    <div
      className="retro-in rounded-brutal border border-line bg-void/60 px-2.5 py-2"
      style={delay(350 + index * 90)}
    >
      <p
        className={cn(
          'truncate font-mono text-lg',
          good ? 'text-acid' : bad ? 'text-destructive' : 'text-foreground'
        )}
      >
        {value}
      </p>
      <p className="truncate text-[11px] text-muted-foreground">{label}</p>
    </div>
  )
}

const HEAT = ['bg-line/40', 'bg-acid/20', 'bg-acid/45', 'bg-acid/70', 'bg-acid']

/**
 * Mapa de calor da semana: 7 linhas (domingo a sábado) × 24 horas.
 * Acende da meia-noite pra frente, coluna por coluna.
 */
export function Heatmap({ rhythm, highlight }: { rhythm: number[]; highlight?: number | null }) {
  const max = Math.max(0, ...rhythm)
  return (
    <div className="w-full">
      <div className="flex gap-1">
        <div className="flex w-3 shrink-0 flex-col justify-between py-px">
          {WEEKDAYS_SHORT.map((d, i) => (
            <span key={i} className="text-center text-[11px] leading-none text-muted-foreground">
              {d}
            </span>
          ))}
        </div>
        <div
          className="grid flex-1 gap-[3px]"
          style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}
          role="img"
          aria-label="Presença por dia da semana e hora"
        >
          {Array.from({ length: 7 * 24 }, (_, cell) => {
            const row = Math.floor(cell / 24)
            const col = cell % 24
            const slot = row * 24 + col
            const level = heatLevel(rhythm[slot] ?? 0, max)
            return (
              <span
                key={cell}
                className={cn(
                  'retro-cell aspect-square rounded-[2px]',
                  HEAT[level],
                  highlight === slot && 'ring-2 ring-burn'
                )}
                style={delay(200 + col * 28 + row * 12)}
              />
            )
          })}
        </div>
      </div>
      <div className="ml-4 mt-1 flex justify-between text-[11px] text-muted-foreground">
        <span>0h</span>
        <span>6h</span>
        <span>12h</span>
        <span>18h</span>
        <span>23h</span>
      </div>
    </div>
  )
}

/** O ano em 12 barras. A mais alta fica cor de fogo. */
export function MonthBars({ months }: { months: number[] }) {
  const max = Math.max(1, ...months)
  const best = months.indexOf(Math.max(...months))
  return (
    <div className="w-full">
      <div className="flex h-32 items-end gap-1.5">
        {months.map((value, i) => (
          <div key={i} className="flex h-full flex-1 flex-col justify-end">
            <div
              className={cn('retro-grow w-full rounded-t-[3px]', i === best ? 'bg-burn' : 'bg-acid/60')}
              style={{ height: `${Math.max(2, (value / max) * 100)}%`, ...delay(200 + i * 70) }}
              title={`${MONTHS[i]}: ${value}`}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5">
        {MONTHS.map((m, i) => (
          <span
            key={m}
            className={cn(
              'flex-1 text-center text-[11px] uppercase',
              i === best ? 'text-burn' : 'text-muted-foreground'
            )}
          >
            {m[0]}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Confete caindo por cima do slide. Decorativo: some com "reduzir movimento". */
export function Confetti({ pieces = 36 }: { pieces?: number }) {
  const bits = React.useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        left: `${(i * 37) % 100}%`,
        color: ['bg-acid', 'bg-burn', 'bg-foreground', 'bg-acid-text'][i % 4],
        style: {
          ['--d' as string]: `${(i * 53) % 900}ms`,
          ['--t' as string]: `${2.2 + ((i * 17) % 10) / 10}s`,
          ['--dx' as string]: `${((i * 29) % 80) - 40}px`,
          ['--rot' as string]: `${360 + ((i * 47) % 360)}deg`
        } as React.CSSProperties
      })),
    [pieces]
  )
  return (
    <div className="retro-confetti pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {bits.map((b, i) => (
        <span key={i} className={b.color} style={{ left: b.left, ...b.style }} />
      ))}
    </div>
  )
}

export interface RetroPerson {
  id: string
  displayName: string
  avatar: string | null
}

export function Avatar({ person, className }: { person: RetroPerson; className?: string }) {
  return (
    <UserAvatar
      src={resolveAssetUrl(person.avatar)}
      memberId={person.id}
      name={person.displayName}
      className={className}
    />
  )
}

/** Citação de mensagem: texto, ou "(uma imagem)" quando não tem texto. */
export function Quote({ text, index = 0 }: { text: string; index?: number }) {
  return (
    <blockquote
      className="retro-in mt-4 rounded-brutal border-2 border-acid-dark bg-void/60 px-4 py-4"
      style={delay(200 + index * 100)}
    >
      <p className="line-clamp-6 whitespace-pre-wrap break-words text-left text-base leading-relaxed text-foreground">
        {text || '(uma imagem)'}
      </p>
    </blockquote>
  )
}
