import * as React from 'react'
import { retro, type GroupWrapped, type UserWrapped } from '@/lib/api-retro'
import { useAuth } from '@/lib/auth-context'
import { useOverlays } from '@/lib/overlay-context'
import { retroSeenKey } from '@/lib/retro-season'
import { RetroStage } from './retro/RetroStage'
import { useGroupSlides, usePersonalSlides } from './retro/slides'

/**
 * RETROSPECTIVA MURCHA — o ano do grupo em slides.
 *
 * ## Por que slides e não uma página
 *
 * Uma página com trinta números é um relatório: os olhos batem no maior e
 * pulam o resto. Um número por tela obriga cada um a ter o seu momento — que
 * é o único jeito de "você passou 143 horas em call" causar alguma coisa.
 *
 * ## Por que um slide some quando não tem dado
 *
 * Porque "0 clipes" e "nenhuma aposta" não são retrospectiva, são ausência. O
 * ano de quem entrou em novembro tem seis slides e todos verdadeiros; enchê-lo
 * de zeros pra igualar ao de quem estava desde janeiro só faria a pessoa
 * fechar.
 *
 * ## Por que os slides do GRUPO vêm no fim
 *
 * Porque o gancho é pessoal ("o SEU ano") e o fecho é coletivo ("e o nosso").
 * Invertido, a pessoa sai da tela achando que viu um painel de estatística.
 *
 * Os slides moram em retro/slides.tsx (os do grupo são os mesmos da
 * apresentação ao vivo, retro/LiveRetro.tsx); a moldura em retro/RetroStage.
 */

export function WrappedModal() {
  const { wrappedOpen, wrappedYear, closeWrapped } = useOverlays()
  const { token, user } = useAuth()

  const [mine, setMine] = React.useState<UserWrapped | null>(null)
  const [group, setGroup] = React.useState<GroupWrapped | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [index, setIndex] = React.useState(0)

  React.useEffect(() => {
    if (!wrappedOpen || !token) return

    let alive = true
    setLoading(true)
    setError(null)
    setIndex(0)
    // Abriu: o botão do cabeçalho perde a bolinha de novidade.
    try {
      localStorage.setItem(retroSeenKey(wrappedYear), '1')
      window.dispatchEvent(new Event('bocas:retro-vista'))
    } catch {
      /* armazenamento indisponível: a bolinha só fica */
    }

    /**
     * As duas de uma vez, e em paralelo.
     *
     * A primeira chamada de cada ano faz o servidor varrer o ano inteiro (ver
     * lib/wrapped.ts). Em paralelo isso acontece UMA vez: a segunda chamada
     * espera o mesmo trabalho em vez de disparar outro.
     */
    void Promise.all([
      retro.wrapped(token, wrappedYear),
      retro.wrapped(token, wrappedYear, 'grupo')
    ])
      .then(([personal, collective]) => {
        if (!alive) return
        setMine(personal?.kind === 'user' ? personal : null)
        setGroup(collective?.kind === 'grupo' ? collective : null)
      })
      .catch((err: unknown) => {
        if (!alive) return
        setError(err instanceof Error ? err.message : 'Não deu pra montar a retrospectiva')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })

    return () => {
      alive = false
    }
  }, [wrappedOpen, wrappedYear, token])

  const personal = usePersonalSlides(mine, wrappedYear)
  const collective = useGroupSlides(mine ? group : null, wrappedYear, { meId: user?.id })
  const slides = React.useMemo(() => [...personal, ...collective], [personal, collective])

  if (!wrappedOpen) return null

  return (
    <RetroStage
      slides={slides}
      index={index}
      onIndex={setIndex}
      onClose={closeWrapped}
      loading={loading}
      loadingText={
        <>
          Somando o ano inteiro…
          <br />
          <span className="text-[11.5px]">isso leva uns segundos na primeira vez</span>
        </>
      }
      error={error}
      empty={
        <>
          Ainda não tem ano o bastante pra contar história.
          <br />
          Volta em dezembro.
        </>
      }
    />
  )
}
