import * as React from 'react'
import { Loader2, Smartphone } from 'lucide-react'
import { PendenciaCard } from './PendenciaCard'
import { useAuth } from '@/lib/auth-context'
import { usePendencias } from '@/lib/pendencias-context'
import { isWeb } from '@/lib/platform'
import { detectPushSupport, getCurrentSubscription, subscribeToPush } from '@/lib/push'

/**
 * PENDÊNCIAS — tudo que o grupo espera de mim, com o botão de responder em
 * cada um. Ver lib/pendencias-context. Desde 09/12/2026 mora no topo da
 * página do sininho (pages/NovidadesPage), não mais numa coluna da direita.
 */
export function PendenciasLista() {
  const { items, loading } = usePendencias()

  return (
    <div className="space-y-2">
      {loading ? (
        <div className="flex h-24 items-center justify-center text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-brutal border border-line px-3 py-4 text-center">
          <p className="text-sm text-muted-foreground">Nada esperando você.</p>
          <p className="text-[11.5px] text-muted-foreground">
            Agenda, enquete e clipe novos aparecem aqui até você responder.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
          {items.map((item) => (
            <PendenciaCard key={item.id} item={item} />
          ))}
        </div>
      )}

      <AvisoNoCelular />
    </div>
  )
}

/**
 * Ninguém tinha o push do celular ligado (censo de 13/10: 0 de 11). Com o
 * launcher fechado, é o único jeito de a pendência chegar — então o convite
 * mora aqui, onde a pessoa está justamente olhando o que perdeu.
 *
 * No site: o botão liga o push deste aparelho na hora. No launcher: diz como.
 */
function AvisoNoCelular() {
  const { token } = useAuth()
  const web = isWeb()
  const [estado, setEstado] = React.useState<'checando' | 'oferecer' | 'ligado' | 'sem-suporte'>(
    web ? 'checando' : 'oferecer'
  )
  const [erro, setErro] = React.useState<string | null>(null)
  const [ligando, setLigando] = React.useState(false)

  React.useEffect(() => {
    if (!web) return
    if (detectPushSupport() !== 'ok') {
      setEstado('sem-suporte')
      return
    }
    let vivo = true
    getCurrentSubscription()
      .then((sub) => vivo && setEstado(sub ? 'ligado' : 'oferecer'))
      .catch(() => vivo && setEstado('oferecer'))
    return () => {
      vivo = false
    }
  }, [web])

  if (estado === 'checando' || estado === 'ligado' || estado === 'sem-suporte') return null

  const ligar = async (): Promise<void> => {
    if (!token || ligando) return
    setLigando(true)
    setErro(null)
    try {
      await subscribeToPush(token)
      setEstado('ligado')
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não deu pra ligar os avisos')
    } finally {
      setLigando(false)
    }
  }

  return (
    <div className="mt-2 rounded-brutal border border-dashed border-line px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
        <Smartphone className="h-3.5 w-3.5 shrink-0 text-acid" aria-hidden />
        Avisos no celular
      </p>
      {web ? (
        <>
          <p className="mt-1 text-[11.5px] text-muted-foreground">
            Com o launcher fechado, é o celular que te lembra da agenda e da enquete.
          </p>
          <button
            type="button"
            disabled={ligando}
            onClick={() => void ligar()}
            className="btn-acid mt-2 w-full rounded-brutal px-3 py-1.5 text-xs disabled:opacity-50"
          >
            {ligando ? 'ligando…' : 'ligar avisos neste aparelho'}
          </button>
          {erro && <p className="mt-1.5 text-[11.5px] text-destructive">{erro}</p>}
        </>
      ) : (
        <p className="mt-1 text-[11.5px] text-muted-foreground">
          Com o launcher fechado, quem te lembra é o celular: abre bocasmurchas.com.br nele, entra
          na sua conta e toca em "ligar avisos" nesta mesma página.
        </p>
      )}
    </div>
  )
}
