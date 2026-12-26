import * as React from 'react'
import { formatCompact } from '@/lib/api-gamification'
import { resolveAssetUrl } from '@/lib/api'
import {
  formatDayKey,
  formatMinutes,
  hourLabel,
  type GroupWrapped,
  type UserWrapped
} from '@/lib/api-retro'
import { useMembers } from '@/lib/members-context'
import {
  MONTHS,
  WEEKDAYS,
  awardCopy,
  bestMonth,
  bookPages,
  callEquivalence,
  formatNumber,
  peakSlot,
  personaCopy,
  slotLabel,
  weekdayTotals
} from '@/lib/retro-season'
import { cn } from '@/lib/utils'
import { ClipPlayer } from '../ClipPlayer'
import {
  Avatar,
  BigNumber,
  CountUp,
  Heatmap,
  MonthBars,
  Quote,
  Tile,
  delay,
  type RetroPerson
} from './RetroParts'

/**
 * OS SLIDES DA RETROSPECTIVA.
 *
 * Um slide some quando não tem dado: "0 clipes" não é retrospectiva, é
 * ausência (ver o comentário longo em WrappedModal.tsx).
 *
 * Os do GRUPO dependem SÓ do payload do grupo — nunca de quem está olhando.
 * É isso que deixa a apresentação ao vivo funcionar: todo launcher monta a
 * mesma lista, então "slide 7" é o mesmo slide em toda tela.
 */

export interface Slide {
  id: string
  /** Slide de comemoração: o palco põe confete por cima. */
  party?: boolean
  render: () => React.ReactNode
}

const compact = (n: number): string => formatCompact(Math.round(n))
const whole = (n: number): string => formatNumber(n)
const mins = (n: number): string => formatMinutes(n)

function useKnown(): (p: RetroPerson) => RetroPerson {
  const { byId } = useMembers()
  return React.useCallback(
    (p: RetroPerson): RetroPerson => {
      // O membro de agora tem o avatar e o nome atualizados; o payload guarda
      // os do dia em que o ano foi calculado.
      const member = byId[p.id]
      return member
        ? { id: member.id, displayName: member.displayName, avatar: member.avatar ?? null }
        : p
    },
    [byId]
  )
}

function dateLabel(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
}

function rhythmHasData(rhythm: number[] | undefined): rhythm is number[] {
  return !!rhythm && rhythm.length === 168 && rhythm.some((v) => v > 0)
}

function monthsHaveData(months: number[] | undefined): months is number[] {
  return !!months && months.length === 12 && months.some((v) => v > 0)
}

// ---------------------------------------------------------------------------
// O SEU ano
// ---------------------------------------------------------------------------

export function usePersonalSlides(mine: UserWrapped | null, year: number): Slide[] {
  const known = useKnown()

  return React.useMemo(() => {
    const slides: Slide[] = []
    if (!mine) return slides
    const me = known(mine.user)

    slides.push({
      id: 'abertura',
      render: () => (
        <div className="text-center">
          <div className="retro-pop mx-auto w-fit rounded-full p-1 retro-glow">
            <Avatar person={me} className="h-20 w-20" />
          </div>
          <p className="retro-in mt-4 text-sm text-muted-foreground" style={delay(250)}>
            Seu ano murcho
          </p>
          <p className="retro-pop retro-gradient-text title-brutal text-7xl" style={delay(400)}>
            {year}
          </p>
          <p className="retro-in mt-3 break-words text-sm text-foreground" style={delay(650)}>
            {me.displayName}
          </p>
          <p className="retro-in mt-6 text-xs text-muted-foreground" style={delay(1000)}>
            seta pra direita, ou espaço, pra continuar
          </p>
        </div>
      )
    })

    if (mine.voiceMinutes > 0) {
      const equiv = callEquivalence(mine.voiceMinutes)
      slides.push({
        id: 'call',
        render: () => (
          <BigNumber
            eyebrow="Você passou"
            value={mine.voiceMinutes}
            format={mins}
            unit="na call"
            note={
              <>
                {equiv && <p className="text-foreground">Isso dá {equiv}.</p>}
                {mine.activeDays > 0 && (
                  <p>
                    espalhados por {mine.activeDays} {mine.activeDays === 1 ? 'dia' : 'dias'} diferentes
                  </p>
                )}
              </>
            }
          />
        )
      })
    }

    if (mine.messages > 0) {
      const quando = hourLabel(mine.peakHour)
      const pages = bookPages(mine.words ?? 0)
      slides.push({
        id: 'mensagens',
        render: () => (
          <BigNumber
            eyebrow="Você mandou"
            value={mine.messages}
            format={compact}
            unit={mine.messages === 1 ? 'mensagem' : 'mensagens'}
            note={
              <>
                {pages >= 2 && (
                  <p className="text-foreground">
                    {whole(mine.words ?? 0)} palavras: um livro de {whole(pages)} páginas 📖
                  </p>
                )}
                {quando && (
                  <p>
                    a maioria {quando}
                    {mine.nightMessages > 50 ? ` — e ${compact(mine.nightMessages)} delas de madrugada` : ''}
                  </p>
                )}
              </>
            }
          />
        )
      })
    }

    if (mine.firstMessage) {
      const first = mine.firstMessage
      slides.push({
        id: 'primeira',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">Como o seu ano começou</p>
            <p className="retro-in mt-1 text-[11.5px] text-muted-foreground" style={delay(100)}>
              a sua primeira mensagem de {year}
            </p>
            <Quote text={first.content} />
            <p className="retro-in mt-2 text-[11.5px] text-muted-foreground" style={delay(500)}>
              {dateLabel(first.at)}
              {first.channelName ? ` · #${first.channelName}` : ''}
            </p>
          </div>
        )
      })
    }

    if (rhythmHasData(mine.rhythm)) {
      const rhythm = mine.rhythm
      const peak = peakSlot(rhythm)
      const days = weekdayTotals(rhythm)
      const favDay = days.indexOf(Math.max(...days))
      slides.push({
        id: 'ritmo',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">O seu ritmo</p>
            {peak && (
              <p className="retro-pop title-brutal mt-1 text-4xl text-acid" style={delay(100)}>
                {slotLabel(peak)}
              </p>
            )}
            <p className="retro-in mb-5 mt-1 text-[11.5px] text-muted-foreground" style={delay(250)}>
              o horário em que você mais apareceu · dia favorito: {WEEKDAYS[favDay]}
            </p>
            <Heatmap rhythm={rhythm} highlight={peak ? peak.weekday * 24 + peak.hour : null} />
          </div>
        )
      })
    }

    if (monthsHaveData(mine.months)) {
      const months = mine.months
      const top = bestMonth(months)
      slides.push({
        id: 'meses',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">O seu ano, mês a mês</p>
            {top && (
              <p className="retro-pop title-brutal mt-1 text-4xl text-burn" style={delay(100)}>
                {top.name}
              </p>
            )}
            <p className="retro-in mb-5 mt-1 text-[11.5px] text-muted-foreground" style={delay(250)}>
              foi o seu mês mais murcho
            </p>
            <MonthBars months={months} />
            <div className="mt-5 grid grid-cols-2 gap-2 text-left">
              {mine.streak && mine.streak.days > 1 && (
                <Tile
                  label={`dias seguidos (até ${formatDayKey(mine.streak.to)})`}
                  value={`${mine.streak.days} dias`}
                  good
                  index={0}
                />
              )}
              {mine.gap && mine.gap.days >= 7 && (
                <Tile
                  label={`o seu sumiço (desde ${formatDayKey(mine.gap.from)})`}
                  value={`${mine.gap.days} dias`}
                  bad
                  index={1}
                />
              )}
            </div>
          </div>
        )
      })
    }

    if (mine.marathon && mine.marathon.minutes >= 60) {
      const marathon = mine.marathon
      slides.push({
        id: 'maratona',
        render: () => (
          <BigNumber
            eyebrow="A sua maior maratona de call, sem sair"
            value={marathon.minutes}
            format={mins}
            tone="burn"
            unit={`em ${dateLabel(marathon.startedAt)}`}
            note={marathon.minutes >= 360 ? 'Alguém checou se você estava bem?' : 'Sem pausa nem pra água.'}
          />
        )
      })
    }

    const words = mine.topWords ?? []
    if (mine.wordOfYear || words.length > 0 || (mine.laughs ?? 0) > 0) {
      slides.push({
        id: 'palavras',
        render: () => (
          <div className="text-center">
            {mine.wordOfYear ? (
              <>
                <p className="retro-in text-sm text-muted-foreground">A palavra que é SUA</p>
                <p className="retro-pop title-brutal mt-2 break-words text-5xl text-acid" style={delay(150)}>
                  “{mine.wordOfYear.word}”
                </p>
                <p className="retro-in mt-2 text-[11.5px] text-muted-foreground" style={delay(350)}>
                  {whole(mine.wordOfYear.count)} vezes, bem mais que o resto do grupo
                </p>
              </>
            ) : (
              <p className="retro-in text-sm text-muted-foreground">Do que você mais falou</p>
            )}
            {words.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {words.map((w, i) => (
                  <span
                    key={w.word}
                    className="retro-pop max-w-full truncate rounded-full border border-line bg-void/60 px-2.5 py-1 text-sm text-foreground"
                    style={delay(500 + i * 90)}
                  >
                    {w.word} <span className="font-mono text-[11px] text-muted-foreground">{w.count}</span>
                  </span>
                ))}
              </div>
            )}
            <div className="mt-5 grid grid-cols-2 gap-2 text-left">
              {(mine.laughs ?? 0) > 0 && (
                <Tile label="risadas por escrito" value={whole(mine.laughs ?? 0)} good index={3} />
              )}
              {mine.topEmoji && (
                <Tile label={`seu emoji (${whole(mine.topEmoji.count)}×)`} value={mine.topEmoji.emoji} index={4} />
              )}
            </div>
            {(mine.longestLaugh ?? 0) >= 8 && (
              <p className="retro-in mt-3 break-all font-mono text-[11.5px] text-muted-foreground" style={delay(1000)}>
                sua maior risada: {'k'.repeat(Math.min(mine.longestLaugh ?? 0, 40))}
              </p>
            )}
          </div>
        )
      })
    }

    if ((mine.reactionsReceived ?? 0) > 0 || (mine.reactionsGiven ?? 0) > 0) {
      const fan = mine.topFan ? known(mine.topFan) : null
      slides.push({
        id: 'reacoes',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">O grupo reagiu a você</p>
            <p className="retro-pop title-brutal mt-1 text-6xl leading-none text-acid" style={delay(100)}>
              <CountUp value={mine.reactionsReceived ?? 0} format={compact} />
            </p>
            <p className="retro-in mt-1 text-sm text-foreground" style={delay(250)}>
              vezes · e você reagiu {whole(mine.reactionsGiven ?? 0)}
              {mine.favoriteReaction ? `, quase sempre com ${mine.favoriteReaction.emoji}` : ''}
            </p>
            {fan && mine.topFan && (
              <div className="retro-in mt-6 flex items-center justify-center gap-3" style={delay(700)}>
                <Avatar person={fan} className="h-12 w-12" />
                <div className="min-w-0 text-left">
                  <p className="text-[11.5px] text-muted-foreground">seu fã número 1</p>
                  <p className="truncate font-display text-lg text-foreground">{fan.displayName}</p>
                  <p className="text-[11.5px] text-muted-foreground">
                    reagiu {whole(mine.topFan.count)} vezes ao que você disse
                  </p>
                </div>
              </div>
            )}
          </div>
        )
      })
    }

    if (mine.topDuo && mine.topDuo.minutes >= 30) {
      const duo = known(mine.topDuo)
      const minutes = mine.topDuo.minutes
      slides.push({
        id: 'duo',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">A pessoa que mais te aguentou</p>
            <div className="my-5 flex items-center justify-center gap-3">
              <div className="retro-pop" style={delay(150)}>
                <Avatar person={me} className="h-14 w-14" />
              </div>
              <span className="retro-in text-2xl text-muted-foreground" style={delay(300)}>
                +
              </span>
              <div className="retro-pop" style={delay(450)}>
                <Avatar person={duo} className="h-14 w-14" />
              </div>
            </div>
            <p className="retro-in break-words title-brutal text-3xl text-acid" style={delay(600)}>
              {duo.displayName}
            </p>
            <p className="retro-in mt-2 text-sm text-muted-foreground" style={delay(750)}>
              {formatMinutes(minutes)} na mesma call
            </p>
          </div>
        )
      })
    }

    if (mine.games > 0) {
      const taxa = Math.round((mine.wins / mine.games) * 100)
      slides.push({
        id: 'jogo',
        render: () => (
          <div className="text-center">
            <BigNumber
              eyebrow="Você jogou"
              value={mine.games}
              format={compact}
              unit={`${mine.games === 1 ? 'partida' : 'partidas'} · ${taxa}% de vitória`}
              note={
                mine.favoriteChampion ? (
                  <p>
                    Sempre de <span className="text-foreground">{mine.favoriteChampion.name}</span> (
                    {mine.favoriteChampion.games}×)
                  </p>
                ) : undefined
              }
            />
            {mine.bestGame && (
              <div className="retro-in mt-5 rounded-brutal border border-line bg-void/60 px-4 py-3" style={delay(1100)}>
                <p className="text-[11.5px] text-muted-foreground">sua melhor partida</p>
                <p className="font-mono text-xl text-burn">
                  {mine.bestGame.kills}/{mine.bestGame.deaths}/{mine.bestGame.assists}
                </p>
                <p className="text-[11.5px] text-muted-foreground">
                  {mine.bestGame.champion ?? 'sem campeão registrado'}
                  {mine.bestGame.result === 'win' ? ' · e ainda ganhou' : ''}
                </p>
              </div>
            )}
          </div>
        )
      })
    }

    if (mine.soundPlays > 0) {
      slides.push({
        id: 'sons',
        render: () => (
          <BigNumber
            eyebrow="Você tocou"
            value={mine.soundPlays}
            format={compact}
            unit={mine.soundPlays === 1 ? 'som' : 'sons'}
            note={
              mine.favoriteSound
                ? `${mine.favoriteSound.emoji} "${mine.favoriteSound.name}" ${mine.favoriteSound.plays}× — a galera agradece`
                : undefined
            }
          />
        )
      })
    }

    if (mine.coinsEarned > 0 || mine.coinsSpent > 0) {
      const tiles: Array<{ label: string; value: string; good?: boolean; bad?: boolean }> = [
        { label: 'gastos', value: compact(mine.coinsSpent) }
      ]
      if (mine.biggestWagerWin > 0) tiles.push({ label: 'maior tacada', value: `+${compact(mine.biggestWagerWin)}`, good: true })
      if (mine.biggestWagerLoss > 0) tiles.push({ label: 'maior prejuízo', value: `-${compact(mine.biggestWagerLoss)}`, bad: true })
      if (mine.tipsGiven > 0) tiles.push({ label: 'gorjeta dada', value: compact(mine.tipsGiven) })
      if (mine.tipsReceived > 0) tiles.push({ label: 'gorjeta recebida', value: compact(mine.tipsReceived), good: true })
      slides.push({
        id: 'murchos',
        render: () => (
          <div className="text-center">
            <BigNumber eyebrow="Passaram pelas suas mãos" value={mine.coinsEarned} format={compact} unit="murchos ganhos" />
            <div className="mt-5 grid grid-cols-2 gap-2 text-left">
              {tiles.map((t, i) => (
                <Tile key={t.label} {...t} index={i + 2} />
              ))}
            </div>
          </div>
        )
      })
    }

    const table = mine.table
    if (table) {
      const tiles: Array<{ label: string; value: string; good?: boolean; bad?: boolean }> = []
      if (table.pokerHands > 0) {
        tiles.push({ label: 'mãos de pôquer', value: whole(table.pokerHands) })
        tiles.push({
          label: 'saldo no pôquer',
          value: `${table.pokerNet >= 0 ? '+' : ''}${compact(table.pokerNet)}`,
          good: table.pokerNet > 0,
          bad: table.pokerNet < 0
        })
      }
      if (table.boardGames > 0) tiles.push({ label: `xadrez e dama (${table.boardWins} vitórias)`, value: whole(table.boardGames) })
      const quizWins = table.quizWins ?? 0
      const quizCorrect = table.quizCorrect ?? 0
      const quotes = table.quotes ?? 0
      if (quizWins > 0 || quizCorrect > 0) tiles.push({ label: `acertos no quiz (${quizWins} vitórias)`, value: whole(quizCorrect) })
      if (quotes > 0) tiles.push({ label: 'frases suas no hall', value: whole(quotes), good: true })
      if (tiles.length > 0) {
        slides.push({
          id: 'mesa',
          render: () => (
            <div className="text-center">
              <p className="retro-in text-sm text-muted-foreground">E na mesa do grupo</p>
              <p className="retro-pop title-brutal mt-1 text-4xl text-acid" style={delay(100)}>
                🃏 ♟️
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2 text-left">
                {tiles.map((t, i) => (
                  <Tile key={t.label} {...t} index={i} />
                ))}
              </div>
            </div>
          )
        })
      }
    }

    if (mine.topClip) {
      const clip = mine.topClip
      const url = resolveAssetUrl(clip.url)
      slides.push({
        id: 'clipe',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">
              {clip.authorId === mine.user.id ? 'Seu clipe do ano' : 'O clipe do ano em que você entrou'}
            </p>
            <p className="retro-in mt-3 break-words font-display text-2xl leading-tight text-foreground" style={delay(150)}>
              {clip.title}
            </p>
            <p className="retro-in mt-1 text-[11.5px] text-muted-foreground" style={delay(250)}>
              por {clip.displayName} · {clip.reactions} {clip.reactions === 1 ? 'reação' : 'reações'}
            </p>
            {url && (
              <div className="retro-in mt-4 rounded-brutal border border-line bg-void/60 px-3 py-2.5 text-left" style={delay(400)}>
                <ClipPlayer src={url} durationMs={clip.durationMs} />
              </div>
            )}
          </div>
        )
      })
    }

    if (mine.topMessage) {
      const top = mine.topMessage
      slides.push({
        id: 'mensagem',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">O que você disse de melhor</p>
            <Quote text={top.content} />
            <p className="retro-in mt-2 text-[11.5px] text-muted-foreground" style={delay(500)}>
              {top.reactions} {top.reactions === 1 ? 'reação' : 'reações'}
              {top.channelName ? ` · #${top.channelName}` : ''} · {dateLabel(top.at)}
            </p>
          </div>
        )
      })
    }

    if (mine.busiestDay) {
      const day = mine.busiestDay
      slides.push({
        id: 'dia',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">Seu dia mais murcho</p>
            <p className="retro-pop title-brutal mt-2 text-4xl text-burn" style={delay(150)}>
              {formatDayKey(day.dayKey)}
            </p>
            <p className="retro-in mt-3 text-sm text-foreground" style={delay(400)}>
              {day.messages > 0 && `${compact(day.messages)} mensagens`}
              {day.messages > 0 && day.voiceMinutes > 0 && ' e '}
              {day.voiceMinutes > 0 && `${formatMinutes(day.voiceMinutes)} de call`}
            </p>
            <p className="retro-in mt-1 text-[11.5px] text-muted-foreground" style={delay(500)}>
              num dia só
            </p>
          </div>
        )
      })
    }

    if ((mine.prints ?? 0) > 0) {
      const prints = mine.prints ?? 0
      const hours = Math.round((mine.printSeconds ?? 0) / 3600)
      const grams = mine.printGrams ?? 0
      slides.push({
        id: 'impressora',
        render: () => (
          <BigNumber
            eyebrow="Na impressora do grupo, você fez"
            value={prints}
            format={compact}
            unit={prints === 1 ? 'peça' : 'peças'}
            note={[
              hours > 0 ? `${hours} h de bico` : null,
              grams > 0
                ? grams >= 1000
                  ? `${(grams / 1000).toFixed(1).replace('.', ',')} kg de plástico`
                  : `${grams} g de plástico`
                : null,
              mine.biggestPrint ? `a mais demorada: ${mine.biggestPrint.title}` : null
            ]
              .filter(Boolean)
              .join(' · ')}
          />
        )
      })
    }

    if (mine.persona) {
      const persona = mine.persona
      const copy = personaCopy(persona.key)
      const also = persona.also ? personaCopy(persona.also) : null
      slides.push({
        id: 'persona',
        party: true,
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">Em {year}, você foi</p>
            <p className="retro-pop mt-3 text-7xl" style={delay(300)} aria-hidden>
              {copy.emoji}
            </p>
            <p className="retro-pop retro-gradient-text title-brutal mt-2 text-5xl" style={delay(550)}>
              {copy.title}
            </p>
            <p className="retro-in mt-3 text-sm text-foreground" style={delay(900)}>
              {copy.line}
            </p>
            {persona.key !== 'presenca' && persona.ratio > 1.05 && (
              <p className="retro-in mt-1 text-[11.5px] text-muted-foreground" style={delay(1050)}>
                {persona.ratio.toLocaleString('pt-BR')}× a média do grupo
              </p>
            )}
            {also && (
              <p className="retro-in mt-5 text-[11.5px] text-muted-foreground" style={delay(1300)}>
                com um pé em {also.emoji} {also.title}
              </p>
            )}
          </div>
        )
      })
    }

    slides.push({
      id: 'placar',
      render: () => (
        <div className="text-center">
          <p className="retro-in text-sm text-muted-foreground">No fim das contas</p>
          <p className="retro-pop title-brutal mt-1 text-5xl text-acid" style={delay(100)}>
            nível {mine.level}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2 text-left">
            <Tile label="xp no ano" value={compact(mine.xp)} index={0} />
            {mine.rank > 0 && <Tile label="no ranking" value={`${mine.rank}º de ${mine.of}`} index={1} />}
            {mine.bestStreak > 0 && (
              <Tile label="maior streak" value={`${mine.bestStreak} ${mine.bestStreak === 1 ? 'dia' : 'dias'}`} index={2} />
            )}
            {mine.badgesEarned > 0 && <Tile label="badges no ano" value={`${mine.badgesEarned}`} index={3} />}
          </div>
        </div>
      )
    })

    return slides
  }, [mine, year, known])
}

// ---------------------------------------------------------------------------
// O ano do GRUPO
// ---------------------------------------------------------------------------

/**
 * `live`: a apresentação da noite — abre com a capa, entrega um prêmio por
 * slide (suspense) e fecha com o "feliz ano novo". Sem `live` (o fim da sua
 * retrospectiva), os prêmios cabem num slide só.
 */
export function useGroupSlides(
  group: GroupWrapped | null,
  year: number,
  opts: { live?: boolean; meId?: string } = {}
): Slide[] {
  const known = useKnown()
  const { live = false, meId } = opts

  return React.useMemo(() => {
    const slides: Slide[] = []
    if (!group) return slides

    if (live) {
      slides.push({
        id: 'g-capa',
        party: true,
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm uppercase tracking-[0.3em] text-muted-foreground">Bocas Murchas apresenta</p>
            <p className="retro-pop title-brutal mt-4 text-5xl text-foreground" style={delay(300)}>
              Retrospectiva
            </p>
            <p className="retro-pop retro-gradient-text title-brutal text-8xl leading-none" style={delay(600)}>
              {year}
            </p>
            <p className="retro-in mt-6 text-sm text-muted-foreground" style={delay(1100)}>
              o ano do grupo, em números que ninguém pediu
            </p>
          </div>
        )
      })
    }

    {
      const equiv = callEquivalence(group.voiceMinutes)
      // Zero não vira quadradinho: "0 partidas" é ausência, não retrospectiva.
      const tiles: Array<{ label: string; value: string }> = []
      if (group.messages > 0) tiles.push({ label: 'mensagens', value: compact(group.messages) })
      if (group.games > 0) tiles.push({ label: 'partidas', value: compact(group.games) })
      if (group.soundPlays > 0) tiles.push({ label: 'sons tocados', value: compact(group.soundPlays) })
      if ((group.reactions ?? 0) > 0) tiles.push({ label: 'reações', value: compact(group.reactions ?? 0) })
      if (group.clips > 0) tiles.push({ label: 'clipes', value: `${group.clips}` })
      if ((group.prints ?? 0) > 0) tiles.push({ label: 'peças impressas', value: `${group.prints}` })
      slides.push({
        id: 'g-grupo',
        render: () => (
          <div className="text-center">
            <BigNumber
              eyebrow={`Juntos, em ${year}, a gente passou`}
              value={group.voiceMinutes}
              format={mins}
              tone="burn"
              unit="de call"
              note={equiv ? <p className="text-foreground">Dá {equiv}.</p> : undefined}
            />
            <div className="mt-5 grid grid-cols-3 gap-2 text-left">
              {tiles.map((t, i) => (
                <Tile key={t.label} {...t} index={i + 3} />
              ))}
            </div>
          </div>
        )
      })
    }

    if ((group.words ?? 0) > 0) {
      const pages = bookPages(group.words ?? 0)
      slides.push({
        id: 'g-livro',
        render: () => (
          <BigNumber
            eyebrow="A gente escreveu"
            value={group.words ?? 0}
            format={whole}
            unit="palavras no chat"
            note={
              <p className="text-foreground">
                Um livro de {whole(pages)} páginas 📖 — {pages > 1000 ? 'uma saga em vários volumes' : pages > 300 ? 'mais grosso que Dom Casmurro' : 'um livro de bolso'}, e quase tudo kkkk.
              </p>
            }
          />
        )
      })
    }

    if (group.firstMessage) {
      const first = group.firstMessage
      const author = known({ id: first.authorId, displayName: first.displayName, avatar: first.avatar })
      slides.push({
        id: 'g-primeira',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">Quem abriu o ano</p>
            <div className="retro-pop mx-auto mt-4 w-fit" style={delay(200)}>
              <Avatar person={author} className="h-14 w-14" />
            </div>
            <p className="retro-in mt-2 break-words font-display text-xl text-foreground" style={delay(350)}>
              {author.displayName}
            </p>
            <Quote text={first.content} index={3} />
            <p className="retro-in mt-2 text-[11.5px] text-muted-foreground" style={delay(700)}>
              {new Date(first.at).toLocaleString('pt-BR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
              {first.channelName ? ` · #${first.channelName}` : ''}
            </p>
          </div>
        )
      })
    }

    if (rhythmHasData(group.rhythm)) {
      const rhythm = group.rhythm
      const peak = peakSlot(rhythm)
      slides.push({
        id: 'g-ritmo',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">O horário nobre do grupo</p>
            {peak && (
              <p className="retro-pop title-brutal mt-1 text-4xl text-acid" style={delay(100)}>
                {slotLabel(peak)}
              </p>
            )}
            <p className="retro-in mb-5 mt-1 text-[11.5px] text-muted-foreground" style={delay(250)}>
              cada quadrado é uma hora da semana; quanto mais verde, mais gente
              {group.busiestChannel ? ` · canal mais movimentado: #${group.busiestChannel.name}` : ''}
            </p>
            <Heatmap rhythm={rhythm} highlight={peak ? peak.weekday * 24 + peak.hour : null} />
          </div>
        )
      })
    }

    if (monthsHaveData(group.months)) {
      const months = group.months
      const top = bestMonth(months)
      // Dezembro do ano corrente ainda está acontecendo: não entra na disputa
      // de "mês mais parado", senão ele sempre ganharia.
      const closed = new Date().getFullYear() === year ? months.slice(0, 11) : months
      const low = closed.indexOf(Math.min(...closed))
      slides.push({
        id: 'g-meses',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">O ano do grupo, mês a mês</p>
            {top && (
              <p className="retro-pop title-brutal mt-1 text-4xl text-burn" style={delay(100)}>
                {top.name}
              </p>
            )}
            <p className="retro-in mb-5 mt-1 text-[11.5px] text-muted-foreground" style={delay(250)}>
              foi o mês mais murcho do ano
              {low >= 0 && top && low !== top.month ? ` · ${MONTHS[low]} foi o mais parado` : ''}
            </p>
            <MonthBars months={months} />
          </div>
        )
      })
    }

    const words = group.topWords ?? []
    if (words.length > 0 || (group.laughs ?? 0) > 0) {
      const max = Math.max(1, ...words.map((w) => w.count))
      slides.push({
        id: 'g-palavras',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">O dicionário do grupo</p>
            <div className="mt-4 flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
              {words.map((w, i) => (
                <span
                  key={w.word}
                  className={cn('retro-pop max-w-full truncate font-display', i === 0 ? 'text-acid' : 'text-foreground')}
                  style={{ fontSize: `${14 + Math.round((w.count / max) * 26)}px`, ...delay(200 + i * 110) }}
                  title={`${w.count} vezes`}
                >
                  {w.word}
                </span>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-2 gap-2 text-left">
              {(group.laughs ?? 0) > 0 && <Tile label="risadas por escrito" value={whole(group.laughs ?? 0)} good index={8} />}
              {group.topEmoji && <Tile label={`emoji do ano (${whole(group.topEmoji.count)}×)`} value={group.topEmoji.emoji} index={9} />}
            </div>
          </div>
        )
      })
    }

    const awards = group.awards ?? []
    if (awards.length > 0) {
      if (live) {
        slides.push({
          id: 'g-premios-capa',
          render: () => (
            <div className="text-center">
              <p className="retro-pop text-7xl" aria-hidden>
                🏆
              </p>
              <p className="retro-pop title-brutal mt-3 text-5xl text-burn" style={delay(250)}>
                Os prêmios
              </p>
              <p className="retro-in mt-3 text-sm text-muted-foreground" style={delay(600)}>
                {awards.length} categorias. Ninguém se inscreveu. Todo mundo concorre.
              </p>
            </div>
          )
        })
        for (const award of awards) {
          const copy = awardCopy(award.key)
          const who = known(award.person)
          const detail = award.detail && copy.detail ? copy.detail(award.detail) : null
          slides.push({
            id: `g-premio-${award.key}`,
            party: true,
            render: () => (
              <div className="text-center">
                <p className="retro-in text-5xl" aria-hidden>
                  {copy.emoji}
                </p>
                <p className="retro-in mt-2 text-sm uppercase tracking-[0.2em] text-muted-foreground" style={delay(150)}>
                  {copy.title}
                </p>
                <div className="retro-pop mx-auto mt-5 w-fit rounded-full p-1 retro-glow" style={delay(900)}>
                  <Avatar person={who} className="h-24 w-24" />
                </div>
                <p className="retro-pop title-brutal mt-3 break-words text-4xl text-acid" style={delay(1100)}>
                  {who.displayName}
                </p>
                <p className="retro-in mt-2 break-all text-base text-foreground" style={delay(1400)}>
                  {copy.value(award.value, award.detail)}
                </p>
                {detail && (
                  <p className="retro-in mt-1 text-[11.5px] text-muted-foreground" style={delay(1550)}>
                    {detail}
                  </p>
                )}
              </div>
            )
          })
        }
      } else {
        slides.push({
          id: 'g-premios',
          render: () => (
            <div>
              <p className="retro-in text-center text-sm text-muted-foreground">Os prêmios do ano</p>
              {/* Duas colunas: são até 14 prêmios, e em lista um embaixo do
                  outro eles passavam da altura do palco. */}
              <ul className="mt-4 grid grid-cols-2 gap-1.5">
                {awards.map((award, i) => {
                  const copy = awardCopy(award.key)
                  const who = known(award.person)
                  return (
                    <li
                      key={award.key}
                      className={cn(
                        'retro-in min-w-0 rounded-brutal border px-2 py-1.5',
                        who.id === meId ? 'border-acid/60 bg-acid/10' : 'border-line bg-void/60'
                      )}
                      style={delay(150 + i * 70)}
                    >
                      <span className="block truncate text-[11px] text-muted-foreground">
                        <span aria-hidden>{copy.emoji}</span> {copy.title}
                      </span>
                      <span className="block truncate text-sm text-foreground">{who.displayName}</span>
                      <span className="block truncate font-mono text-[11px] text-acid">
                        {award.key === 'kkk' ? `${award.value} letras de k` : copy.value(award.value, award.detail)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })
      }
    }

    const personas = group.personas ?? []
    if (personas.length > 1) {
      slides.push({
        id: 'g-personas',
        render: () => (
          <div>
            <p className="retro-in text-center text-sm text-muted-foreground">Quem é quem no grupo</p>
            <ul className="mt-4 grid grid-cols-2 gap-1.5">
              {personas.slice(0, 12).map((p, i) => {
                const who = known(p)
                const copy = personaCopy(p.persona.key)
                return (
                  <li
                    key={p.id}
                    className={cn(
                      'retro-pop flex items-center gap-2 rounded-brutal border px-2 py-1.5',
                      p.id === meId ? 'border-acid/60 bg-acid/10' : 'border-line bg-void/60'
                    )}
                    style={delay(150 + i * 90)}
                  >
                    <Avatar person={who} className="h-7 w-7 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-foreground">{who.displayName}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {copy.emoji} {copy.title}
                      </span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })
    }

    if (group.topPair) {
      const a = known(group.topPair.a)
      const b = known(group.topPair.b)
      const minutes = group.topPair.minutes
      slides.push({
        id: 'g-dupla',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">A dupla do ano</p>
            <div className="my-5 flex items-center justify-center gap-3">
              <div className="retro-pop" style={delay(200)}>
                <Avatar person={a} className="h-16 w-16" />
              </div>
              <span className="retro-pop text-3xl" style={delay(400)} aria-hidden>
                💞
              </span>
              <div className="retro-pop" style={delay(600)}>
                <Avatar person={b} className="h-16 w-16" />
              </div>
            </div>
            <p className="retro-in break-words title-brutal text-3xl text-acid" style={delay(800)}>
              {a.displayName} & {b.displayName}
            </p>
            <p className="retro-in mt-2 text-sm text-muted-foreground" style={delay(1000)}>
              {formatMinutes(minutes)} juntos na mesma call. Casa logo.
            </p>
          </div>
        )
      })
    }

    if (group.topMessage) {
      const top = group.topMessage
      slides.push({
        id: 'g-mensagem',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">A mensagem mais reagida do ano</p>
            <Quote text={top.content} />
            <p className="retro-in mt-2 text-[11.5px] text-muted-foreground" style={delay(500)}>
              {top.displayName} · {top.reactions} {top.reactions === 1 ? 'reação' : 'reações'}
              {top.channelName ? ` · #${top.channelName}` : ''} · {dateLabel(top.at)}
            </p>
          </div>
        )
      })
    }

    if (group.topClip) {
      const clip = group.topClip
      const url = resolveAssetUrl(clip.url)
      slides.push({
        id: 'g-clipe',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">O clipe do ano</p>
            <p className="retro-in mt-3 break-words font-display text-2xl leading-tight text-foreground" style={delay(150)}>
              {clip.title}
            </p>
            <p className="retro-in mt-1 text-[11.5px] text-muted-foreground" style={delay(250)}>
              por {clip.displayName} · {clip.reactions} {clip.reactions === 1 ? 'reação' : 'reações'}
            </p>
            {url && (
              <div className="retro-in mt-4 rounded-brutal border border-line bg-void/60 px-3 py-2.5 text-left" style={delay(400)}>
                <ClipPlayer src={url} durationMs={clip.durationMs} />
              </div>
            )}
          </div>
        )
      })
    }

    if (group.busiestDay) {
      const day = group.busiestDay
      slides.push({
        id: 'g-dia',
        render: () => (
          <div className="text-center">
            <p className="retro-in text-sm text-muted-foreground">O dia mais murcho do ano</p>
            <p className="retro-pop title-brutal mt-2 text-5xl text-burn" style={delay(150)}>
              {formatDayKey(day.dayKey)}
            </p>
            <p className="retro-in mt-3 text-sm text-foreground" style={delay(400)}>
              {day.messages > 0 && `${compact(day.messages)} mensagens`}
              {day.messages > 0 && day.voiceMinutes > 0 && ' e '}
              {day.voiceMinutes > 0 && `${formatMinutes(day.voiceMinutes)} de call somando todo mundo`}
            </p>
            <p className="retro-in mt-1 text-[11.5px] text-muted-foreground" style={delay(550)}>
              alguém lembra o que aconteceu?
            </p>
          </div>
        )
      })
    }

    if (group.members.length > 1) {
      slides.push({
        id: 'g-podio',
        render: () => (
          <div>
            <p className="retro-in text-center text-sm text-muted-foreground">O pódio do ano</p>
            <ul className="mt-4 space-y-1.5">
              {group.members.slice(0, 8).map((member, i) => {
                const who = known(member)
                return (
                  <li
                    key={member.id}
                    className={cn(
                      'retro-in flex items-center gap-2 rounded-brutal border px-2.5 py-1.5',
                      member.id === meId ? 'border-acid/60 bg-acid/10' : 'border-line bg-void/60'
                    )}
                    // De baixo pra cima: o primeiro lugar aparece por último.
                    style={delay(200 + (Math.min(8, group.members.length) - i) * 160)}
                  >
                    <span className="w-5 shrink-0 text-center font-mono text-sm text-muted-foreground">
                      {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}
                    </span>
                    <Avatar person={who} className="h-6 w-6 shrink-0" />
                    <span className="min-w-0 flex-1 truncate text-sm text-foreground">{who.displayName}</span>
                    <span className="shrink-0 font-mono text-[11.5px] text-acid">{compact(member.xp)} XP</span>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })
    }

    if (live) {
      slides.push({
        id: 'g-fim',
        party: true,
        render: () => (
          <div className="text-center">
            <p className="retro-pop text-7xl" aria-hidden>
              🥂
            </p>
            <p className="retro-pop retro-gradient-text title-brutal mt-3 text-6xl" style={delay(300)}>
              Feliz {year + 1}
            </p>
            <p className="retro-in mt-4 text-sm text-foreground" style={delay(700)}>
              Obrigado por murchar junto.
            </p>
            <p className="retro-in mt-2 text-[11.5px] text-muted-foreground" style={delay(900)}>
              A sua retrospectiva pessoal continua no botão lá em cima, até o fim do ano.
            </p>
          </div>
        )
      })
    }

    return slides
  }, [group, year, live, meId, known])
}
