import * as React from 'react'
import { ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Confetti } from './RetroParts'
import type { Slide } from './slides'

/**
 * O PALCO da retrospectiva: a moldura em comum entre a sua (você passa os
 * slides) e a ao vivo (quem apresenta passa por todo mundo).
 *
 * Sem `onIndex`, quem olha não navega — é o caso de quem assiste à
 * apresentação: o slide é o que o apresentador escolheu.
 *
 * Camada própria (não Radix Dialog) — ver lib/interaction-guard.ts.
 */
export function RetroStage({
  slides,
  index,
  onIndex,
  onClose,
  closeLabel = 'Fechar',
  loading,
  loadingText,
  error,
  empty,
  badge,
  footer,
  wide
}: {
  slides: Slide[]
  index: number
  onIndex?: (next: number) => void
  onClose: () => void
  closeLabel?: string
  loading?: boolean
  loadingText?: React.ReactNode
  error?: string | null
  empty?: React.ReactNode
  /** Selo em cima (ex.: "AO VIVO · Sam apresentando"). */
  badge?: React.ReactNode
  /** Linha embaixo, no lugar do "3 / 20" (ex.: controles de quem apresenta). */
  footer?: React.ReactNode
  /** Palco maior: a apresentação ao vivo vai pra TV/tela cheia. */
  wide?: boolean
}) {
  const safeIndex = Math.min(index, Math.max(0, slides.length - 1))
  const current = slides[safeIndex]

  const go = React.useCallback(
    (delta: number) => {
      if (!onIndex) return
      const next = Math.max(0, Math.min(slides.length - 1, safeIndex + delta))
      if (next !== safeIndex) onIndex(next)
    },
    [onIndex, slides.length, safeIndex]
  )

  React.useEffect(() => {
    const handle = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (!onIndex) return
      if (event.key === 'ArrowRight' || event.key === ' ' || event.key === 'PageDown') {
        event.preventDefault()
        go(1)
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault()
        go(-1)
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [onClose, onIndex, go])

  return (
    <div className="fixed inset-0 z-dialogo flex items-center justify-center bg-black/85 p-4 sm:p-6">
      <div
        className={cn(
          'card-acid relative flex w-full flex-col overflow-hidden rounded-brutal p-5 sm:p-6',
          wide ? 'h-[min(92vh,820px)] max-w-2xl' : 'h-[min(90vh,720px)] max-w-lg'
        )}
      >
        <button
          type="button"
          aria-label={closeLabel}
          title={closeLabel}
          onClick={onClose}
          className="absolute right-3 top-3 z-conteudo rounded-brutal p-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>

        {badge && <div className="mb-3 flex shrink-0 justify-center pr-8">{badge}</div>}

        {/* Uma faixa por slide — igual story. */}
        {slides.length > 1 && !loading && (
          <div className="mb-4 flex shrink-0 gap-1 pr-8">
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Slide ${i + 1}`}
                disabled={!onIndex}
                onClick={() => onIndex?.(i)}
                className={cn(
                  'h-1 min-w-0 flex-1 rounded-full transition-colors duration-300',
                  i <= safeIndex ? 'bg-acid' : 'bg-line-strong',
                  !onIndex && 'cursor-default'
                )}
              />
            ))}
          </div>
        )}

        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-y-auto overflow-x-hidden">
          {loading && (
            <div className="text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-acid" />
              <div className="mt-3 text-sm text-muted-foreground">
                {loadingText ?? 'Somando o ano inteiro…'}
              </div>
            </div>
          )}

          {!loading && error && (
            <p className="rounded-brutal border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          )}

          {!loading && !error && slides.length === 0 && (
            <div className="text-center text-sm leading-relaxed text-muted-foreground">
              {empty ?? 'Ainda não tem ano o bastante pra contar história.'}
            </div>
          )}

          {!loading && !error && current && (
            // A `key` remonta o slide: toda animação de entrada toca de novo.
            <div key={current.id} className="w-full py-2">
              {current.party && <Confetti />}
              <div className="relative">{current.render()}</div>
            </div>
          )}

          {/* Clicar na metade da direita avança, na da esquerda volta: o
              gesto de story, que no celular é o natural. */}
          {onIndex && !loading && slides.length > 1 && (
            <>
              <button
                type="button"
                tabIndex={-1}
                aria-hidden
                onClick={() => go(-1)}
                className="absolute inset-y-0 left-0 w-1/5 cursor-w-resize opacity-0"
              />
              <button
                type="button"
                tabIndex={-1}
                aria-hidden
                onClick={() => go(1)}
                className="absolute inset-y-0 right-0 w-1/5 cursor-e-resize opacity-0"
              />
            </>
          )}
        </div>

        {!loading && slides.length > 0 && (
          <div className="mt-4 flex shrink-0 items-center justify-between gap-2">
            {onIndex ? (
              <button
                type="button"
                onClick={() => go(-1)}
                disabled={safeIndex === 0}
                aria-label="Anterior"
                className="rounded-brutal p-2 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            ) : (
              <span className="w-9" />
            )}
            <div className="flex min-w-0 flex-1 items-center justify-center gap-3">
              <span className="font-mono text-[11.5px] text-muted-foreground">
                {safeIndex + 1} / {slides.length}
              </span>
              {footer}
            </div>
            {onIndex ? (
              <button
                type="button"
                onClick={() => go(1)}
                disabled={safeIndex >= slides.length - 1}
                aria-label="Próximo"
                className="rounded-brutal p-2 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            ) : (
              <span className="w-9" />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
