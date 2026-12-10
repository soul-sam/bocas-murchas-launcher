import * as React from 'react'
import { Box, Clock, Layers } from 'lucide-react'
import { GalleryTab } from '@/components/print/GalleryTab'
import { gramsLabel } from '@/components/print/print-bits'
import { formatSeconds, printApi, type PrintStats } from '@/lib/api-print'
import { useAuth } from '@/lib/auth-context'

/**
 * A aba IMPRESSÕES do perfil: quanto a pessoa já imprimiu e o mural só dela.
 *
 * Conta peça PRONTA, que é a mesma régua das conquistas da impressora: a que
 * falhou ou foi cancelada não entra no número nem no mural.
 */
export function ProfilePrints({
  userId,
  isSelf,
  canQueue
}: {
  userId: string
  isSelf: boolean
  /** Quem está olhando usa a impressora? Libera o "quero uma igual". */
  canQueue: boolean
}) {
  const { token } = useAuth()
  const [stats, setStats] = React.useState<PrintStats | null>(null)

  React.useEffect(() => {
    let alive = true
    printApi
      .stats(token, userId)
      .then((res) => alive && setStats(res.stats))
      .catch(() => {
        // API antiga ou fora: os quadros ficam com "—" e o mural abre igual.
      })
    return () => {
      alive = false
    }
  }, [token, userId])

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-3 gap-2">
        <Total icon={<Clock className="h-3.5 w-3.5 shrink-0" />} label="Horas" value={stats && formatSeconds(stats.seconds)} />
        <Total icon={<Box className="h-3.5 w-3.5 shrink-0" />} label="Peças" value={stats && String(stats.pieces)} />
        <Total
          icon={<Layers className="h-3.5 w-3.5 shrink-0" />}
          label="Filamento"
          value={stats && (gramsLabel(stats.grams) ?? '0 g')}
        />
      </dl>

      <GalleryTab
        userId={userId}
        canQueue={canQueue}
        empty={
          <div className="rounded-brutal border-2 border-dashed border-line-strong p-6 text-center">
            <p className="font-display text-sm uppercase tracking-wider text-foreground">Nenhuma peça ainda</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {isSelf
                ? 'Quando a sua primeira peça ficar pronta, ela aparece aqui.'
                : 'Ainda não saiu nada pronto no nome dessa pessoa.'}
            </p>
          </div>
        }
      />
    </div>
  )
}

function Total({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | null }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-brutal border border-line bg-void/60 px-3 py-2">
      <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </dt>
      <dd className="truncate font-mono text-lg font-bold leading-tight tabular-nums text-foreground">{value ?? '—'}</dd>
    </div>
  )
}
