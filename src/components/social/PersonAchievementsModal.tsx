import * as React from 'react'
import { createPortal } from 'react-dom'
import { Loader2, Search, X } from 'lucide-react'
import { gamification as api, type AchievementBadge, type AchievementsBoard } from '@/lib/api-gamification'
import { useAuth } from '@/lib/auth-context'
import type { Member } from '@/lib/members-context'
import { useFocusTrap } from '@/lib/use-focus-trap'
import { BadgeTile, RarityTag } from './achievement-bits'

/**
 * AS CONQUISTAS DE UMA PESSOA — só o que ela tem, aberto do perfil completo.
 *
 * O painel de conquistas (AchievementsModal) é o catálogo visto por QUEM
 * OLHA: progresso, vitrine e filtros são meus. Aqui a lista é a do dono do
 * perfil. Vem da mesma rota, cruzando com `owners`, porque ela já esconde o
 * nome do ovo que quem olha ainda não achou.
 *
 * No body e acima do perfil, com foco preso: o Esc fecha esta janela e deixa
 * o perfil aberto. O estado mora no perfil, e não no overlay-context, pra
 * funcionar também nas janelas próprias, que não montam o painel grande.
 */

type Sort = 'rarest' | 'recent' | 'name'

const SORTS: { id: Sort; label: string }[] = [
  { id: 'rarest', label: 'Mais raras' },
  { id: 'recent', label: 'Recentes' },
  { id: 'name', label: 'A–Z' }
]

const shortDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })

type OwnedBadge = AchievementBadge & { earnedAt: string }

/** As badges da pessoa, com a data DELA no lugar da minha. */
function badgesOf(board: AchievementsBoard, userId: string): OwnedBadge[] {
  return board.badges.flatMap((badge) => {
    const own = badge.owners.find((o) => o.userId === userId)
    return own ? [{ ...badge, earnedAt: own.earnedAt }] : []
  })
}

export function PersonAchievementsModal({ member, onClose }: { member: Member; onClose: () => void }) {
  const { token } = useAuth()
  const [board, setBoard] = React.useState<AchievementsBoard | null>(null)
  const [failed, setFailed] = React.useState(false)
  const [sort, setSort] = React.useState<Sort>('rarest')
  const [query, setQuery] = React.useState('')
  const panelRef = useFocusTrap<HTMLDivElement>(true, onClose)

  React.useEffect(() => {
    if (!token) return
    let alive = true
    api
      .achievements(token)
      .then((next) => alive && setBoard(next))
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [token])

  const owned = React.useMemo(() => (board ? badgesOf(board, member.id) : []), [board, member.id])
  const visible = React.useMemo(() => {
    const q = query.trim().toLocaleLowerCase('pt-BR')
    return owned
      .filter((b) => !q || `${b.name} ${b.description}`.toLocaleLowerCase('pt-BR').includes(q))
      .sort((a, b) => {
        if (sort === 'recent') return b.earnedAt.localeCompare(a.earnedAt)
        if (sort === 'name') return a.name.localeCompare(b.name, 'pt-BR')
        return b.points - a.points || a.name.localeCompare(b.name, 'pt-BR')
      })
  }, [owned, query, sort])

  return createPortal(
    <div
      // O clique sobe pela árvore do React até o véu do perfil, que fecharia junto.
      onClick={(event) => {
        event.stopPropagation()
        if (event.target === event.currentTarget) onClose()
      }}
      className="fixed inset-0 z-perfil flex items-center justify-center bg-black/70 p-3 sm:p-6"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Conquistas de ${member.displayName}`}
        className="card-acid relative flex max-h-[85dvh] w-full max-w-xl flex-col rounded-brutal p-4 sm:p-5"
      >
        <button
          type="button"
          aria-label="Fechar as conquistas"
          onClick={onClose}
          className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-3 min-w-0 pr-8">
          <h2 className="title-brutal truncate text-2xl">Conquistas de {member.displayName}</h2>
          <p className="text-[11.5px] text-muted-foreground">
            {board ? `${owned.length} de ${board.badges.length}` : failed ? '' : 'Abrindo…'}
          </p>
        </div>

        {failed ? (
          <p className="text-xs text-destructive">Não deu pra abrir as conquistas agora.</p>
        ) : !board ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                aria-label="Ordenar"
                className="rounded-brutal border border-line bg-void px-2 py-1 text-[11.5px] text-foreground"
              >
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <label className="flex min-w-[140px] flex-1 items-center gap-1.5 rounded-brutal border border-line bg-void px-2 py-1">
                <Search className="h-3 w-3 shrink-0 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="buscar"
                  aria-label="Buscar conquista"
                  className="w-full bg-transparent text-[11.5px] text-foreground outline-none placeholder:text-muted-foreground"
                />
              </label>
            </div>

            <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
              {visible.map((badge) => (
                <li
                  key={badge.id}
                  className="flex items-center gap-3 rounded-brutal border border-line bg-void px-2.5 py-2"
                >
                  <BadgeTile badge={badge} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="truncate text-[13px] font-semibold text-foreground">{badge.name}</span>
                      <RarityTag rarity={badge.tier} className="ml-auto" />
                    </div>
                    <div className="flex items-baseline gap-2 text-[11.5px] text-muted-foreground">
                      <span className="min-w-0 flex-1">
                        {badge.secret ? (badge.hint ?? badge.description) : badge.description}
                      </span>
                      <span className="shrink-0 font-mono text-[11px]">{shortDate(badge.earnedAt)}</span>
                    </div>
                  </div>
                </li>
              ))}
              {visible.length === 0 && (
                <li className="px-3 py-6 text-center text-[12px] text-muted-foreground">
                  {owned.length === 0 ? 'Nenhuma conquista ainda.' : 'Nada por aqui com essa busca.'}
                </li>
              )}
            </ul>
          </>
        )}
      </div>
    </div>,
    document.body
  )
}
