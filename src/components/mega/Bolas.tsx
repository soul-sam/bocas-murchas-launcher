import * as React from 'react'
import { Clover } from 'lucide-react'
import { dezena } from '@/lib/mega-ui'
import { cn } from '@/lib/utils'

/** Peças pequenas da tela do bolão: as bolinhas das dezenas e o ícone. */

export const MegaIcon = Clover

/**
 * Uma fileira de dezenas. Com `sorteadas`, quem acertou vira dourado — é o
 * que o olho procura primeiro na conferência.
 */
export function Bolas({
  dezenas,
  sorteadas,
  tamanho = 'sm',
  className
}: {
  dezenas: number[]
  sorteadas?: number[] | null
  tamanho?: 'sm' | 'md'
  className?: string
}) {
  const acerto = React.useMemo(() => new Set(sorteadas ?? []), [sorteadas])
  return (
    <span className={cn('flex flex-wrap gap-1', className)}>
      {dezenas.map((n) => {
        const bateu = acerto.has(n)
        return (
          <span
            key={n}
            className={cn(
              'inline-flex shrink-0 items-center justify-center rounded-full border font-mono tabular-nums',
              tamanho === 'md' ? 'h-9 w-9 text-sm' : 'h-7 w-7 text-xs',
              bateu
                ? 'border-burn bg-burn text-void'
                : sorteadas
                  ? 'border-line text-muted-foreground'
                  : 'border-acid-dark/70 bg-acid/10 text-foreground'
            )}
          >
            {dezena(n)}
          </span>
        )
      })}
    </span>
  )
}
