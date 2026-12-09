import * as React from 'react'
import { Bell, BellRing, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import { PendenciasLista } from '@/components/social/PendenciasLista'
import {
  CHANGELOG_CATEGORIES,
  changelogPage,
  filterChangelog,
  formatChangelogDate,
  type ChangelogCategory,
  type ChangelogEntry
} from '@/lib/changelog'
import { usePendencias } from '@/lib/pendencias-context'
import { cn } from '@/lib/utils'

type Filtro = ChangelogCategory | 'outros' | null

const LABEL_BY_ID = new Map(CHANGELOG_CATEGORIES.map((c) => [c.id, c.label]))

/**
 * O SININHO — página inteira (09/12/2026). Era uma coluna na direita do chat.
 *
 * Em cima, as pendências (agenda, enquete, clipe) — o que o grupo espera de
 * você. Embaixo, o histórico de atualizações do launcher: cada versão com a
 * data e o que mudou, mais nova primeiro, 10 por página, com filtro por
 * categoria. A fonte é `lib/changelog.ts`, o mesmo texto do aviso de
 * "Atualizado".
 */
export function NovidadesPage() {
  const { count } = usePendencias()
  const [filtro, setFiltro] = React.useState<Filtro>(null)
  const [page, setPage] = React.useState(1)
  const listaRef = React.useRef<HTMLDivElement>(null)

  const filtradas = React.useMemo(() => filterChangelog(filtro), [filtro])
  const atual = changelogPage(page, filtradas)

  const irPara = (next: number): void => {
    setPage(next)
    listaRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  const escolher = (next: Filtro): void => {
    setFiltro(next)
    setPage(1)
  }

  const BellIcon = count > 0 ? BellRing : Bell

  return (
    <div className="flex-1 overflow-auto">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 p-4 sm:p-8">
        <header className="flex items-center gap-3">
          <BellIcon className="h-8 w-8 shrink-0 text-acid" />
          <div className="min-w-0">
            <h1 className="title-brutal text-2xl leading-none sm:text-3xl">Pendências e novidades</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              O que o grupo espera de você, e tudo que já mudou no launcher.
            </p>
          </div>
        </header>

        <section className="space-y-3">
          <h2 className="font-mono text-[11.5px] uppercase tracking-widest text-muted-foreground">
            Pendências{count > 0 && ` · ${count}`}
          </h2>
          <PendenciasLista />
        </section>

        <section className="space-y-4" ref={listaRef}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="flex items-center gap-1.5 font-mono text-[11.5px] uppercase tracking-widest text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-acid" aria-hidden />
              Atualizações · {atual.total}
            </h2>
          </div>

          <div role="tablist" aria-label="Filtrar por categoria" className="flex flex-wrap gap-1.5">
            <FiltroChip ativo={filtro === null} onClick={() => escolher(null)}>
              Todas
            </FiltroChip>
            {CHANGELOG_CATEGORIES.map((c) => (
              <FiltroChip key={c.id} ativo={filtro === c.id} onClick={() => escolher(c.id)}>
                {c.label}
              </FiltroChip>
            ))}
          </div>

          {atual.entries.length === 0 ? (
            <p className="rounded-brutal border border-line px-3 py-6 text-center text-sm text-muted-foreground">
              Nenhuma atualização nessa categoria.
            </p>
          ) : (
            <ol className="space-y-3">
              {atual.entries.map((entry) => (
                <VersaoCard key={entry.version} entry={entry} />
              ))}
            </ol>
          )}

          {atual.pages > 1 && (
            <nav aria-label="Páginas" className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => irPara(atual.page - 1)}
                disabled={atual.page <= 1}
                className="inline-flex items-center gap-1 rounded-brutal border border-line px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-void-light hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
                Mais novas
              </button>
              <span className="font-mono text-xs text-muted-foreground">
                página {atual.page} de {atual.pages}
              </span>
              <button
                type="button"
                onClick={() => irPara(atual.page + 1)}
                disabled={atual.page >= atual.pages}
                className="inline-flex items-center gap-1 rounded-brutal border border-line px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-void-light hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent"
              >
                Mais antigas
                <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            </nav>
          )}
        </section>
      </div>
    </div>
  )
}

function FiltroChip({
  ativo,
  onClick,
  children
}: {
  ativo: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={ativo}
      onClick={onClick}
      className={cn(
        'shrink-0 rounded-brutal border px-3 py-1.5 text-sm transition-colors',
        ativo
          ? 'border-acid/60 bg-acid/10 text-acid'
          : 'border-line text-muted-foreground hover:bg-void-light hover:text-foreground'
      )}
    >
      {children}
    </button>
  )
}

function VersaoCard({ entry }: { entry: ChangelogEntry }) {
  const categorias = entry.categories?.length ? entry.categories : (['outros'] as const)
  return (
    <li className="rounded-brutal border border-line bg-void/40 p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-mono text-sm font-bold text-acid">v{entry.version}</span>
        <time dateTime={entry.date} className="font-mono text-xs text-muted-foreground">
          {formatChangelogDate(entry.date)}
        </time>
        <span className="ml-auto flex flex-wrap gap-1">
          {categorias.map((c) => (
            <span
              key={c}
              className="rounded-brutal border border-line px-1.5 py-0.5 text-[11px] text-muted-foreground"
            >
              {LABEL_BY_ID.get(c)}
            </span>
          ))}
        </span>
      </div>
      <h3 className="mt-2 font-display text-base text-foreground">{entry.headline}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {entry.items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
      {entry.note && (
        <p className="mt-3 rounded-brutal border border-dashed border-line px-3 py-2 text-xs text-muted-foreground">
          {entry.note}
        </p>
      )}
    </li>
  )
}
