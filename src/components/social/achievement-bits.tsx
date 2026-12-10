import { HelpCircle } from 'lucide-react'
import {
  RARITY_COLOR,
  RARITY_GLYPH,
  RARITY_LABEL,
  RARITY_STYLE,
  type AchievementBadge,
  type Rarity
} from '@/lib/api-gamification'
import { BadgeIcon } from '@/lib/cosmetic-icons'
import { cn } from '@/lib/utils'

/** Pedaços que o catálogo de conquistas e as conquistas de uma pessoa dividem. */

/** O quadradinho da badge, na cor do tier REAL. */
export function BadgeTile({ badge, size = 'md' }: { badge: AchievementBadge; size?: 'md' | 'lg' }) {
  const style = RARITY_STYLE[badge.tier]
  const owned = !!badge.earnedAt
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-brutal border bg-void',
        size === 'lg' ? 'h-14 w-14' : 'h-9 w-9',
        !owned && 'opacity-45'
      )}
      style={{
        borderColor: style.ring,
        background: owned ? style.wash : undefined,
        boxShadow: owned ? style.glow : undefined,
        color: RARITY_COLOR[badge.tier]
      }}
    >
      {badge.secret ? (
        <HelpCircle className={size === 'lg' ? 'h-7 w-7' : 'h-4 w-4'} />
      ) : (
        <BadgeIcon badgeId={badge.id} className={size === 'lg' ? 'h-7 w-7' : 'h-4 w-4'} />
      )}
    </span>
  )
}

export function RarityTag({ rarity, className }: { rarity: Rarity; className?: string }) {
  return (
    <span className={cn('whitespace-nowrap text-[11px]', className)} style={{ color: RARITY_COLOR[rarity] }}>
      {RARITY_GLYPH[rarity]} {RARITY_LABEL[rarity]}
    </span>
  )
}
