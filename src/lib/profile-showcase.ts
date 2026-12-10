import type { Badge, Rarity } from './api-gamification'

/** Quantas conquistas o perfil mostra. Igual ao SHOWCASE_SIZE da API. */
const SHOWCASE_SIZE = 3

const RARITY_RANK: Record<Rarity, number> = { common: 0, rare: 1, epic: 2, legendary: 3, supreme: 4 }

/** Ovo de páscoa é segredo: o nome entrega a solução pra quem ainda não achou. */
const isEgg = (badge: Badge): boolean => badge.id.startsWith('ovo-')

/**
 * As 3 conquistas do perfil: as que a pessoa escolheu, na ordem dela, e as
 * vagas que sobrarem com as mais raras que ela tem (empate: a mais recente).
 * Ovo não entra sozinho — só se a própria pessoa pôs na vitrine.
 */
export function showcaseBadges(profile: { badges: Badge[]; showcase?: string[] }): Badge[] {
  const pinned = (profile.showcase ?? [])
    .map((id) => profile.badges.find((b) => b.id === id))
    .filter((b): b is Badge => !!b)
    .slice(0, SHOWCASE_SIZE)
  const rarest = profile.badges
    .filter((b) => !pinned.includes(b) && !isEgg(b))
    .sort(
      (a, b) =>
        (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0) || b.earnedAt.localeCompare(a.earnedAt)
    )
  return [...pinned, ...rarest].slice(0, SHOWCASE_SIZE)
}
