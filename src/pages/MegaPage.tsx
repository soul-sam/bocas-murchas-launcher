import * as React from 'react'
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Lock,
  LockOpen,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  ShoppingCart,
  Shuffle,
  Trash2,
  Trophy,
  X
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { UserAvatar } from '@/components/ui/avatar'
import { Bolas, MegaIcon } from '@/components/mega/Bolas'
import { Volante } from '@/components/mega/Volante'
import { FormBolao } from '@/components/mega/FormBolao'
import { Chips, Secao, Vazio } from '@/components/futebol/comum'
import { ApiError, resolveAssetUrl } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useMembers } from '@/lib/members-context'
import { useSocketClient } from '@/lib/socket-context'
import { openExternal } from '@/lib/rich-text'
import { SITE_CAIXA, mega, type Bolao, type BolaoResumo, type Jogo, type NovoBolao, type Pagamento } from '@/lib/api-mega'
import {
  MINIMO_CARRINHO,
  TETO_ONLINE_DIA,
  contagem,
  lerDezenas,
  linhaDoJogo,
  passoDoBolao,
  premioDaCota,
  quando,
  reais,
  reaisGrande,
  textoDoCarrinho,
  textoDoResumo,
  type Passo
} from '@/lib/mega-ui'
import { cn } from '@/lib/utils'

/**
 * BOLÃO DA MEGA — a tela (rota /mega).
 *
 * O caminho do bolão em três passos, sempre visíveis no topo:
 *   1. ESCOLHER — cada um diz "tô dentro" (1 a 10 cotas), paga a cota no Pix
 *      de quem organiza e marca os jogos no volante até o valor das cotas.
 *   2. COMPRAR — o organizador fecha; a tela reparte os jogos em carrinhos de
 *      até R$ 500 (teto diário do site da Caixa por CPF), com o texto pronto
 *      pra copiar e o botão do site. Quem compra marca o carrinho.
 *   3. CONFERIR — o organizador puxa o resultado da Caixa (ou digita) e cada
 *      jogo acende as dezenas que bateram.
 *
 * Tudo que muda chega pelo socket `mega:mudou`, então a tela de todo mundo
 * anda junto.
 */

const SALVO = 'bocas:mega:bolao'

function mensagem(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Sem conexão com o servidor. Tenta de novo.'
}

export function MegaPage() {
  const { token } = useAuth()
  const { socket } = useSocketClient()
  const [lista, setLista] = React.useState<BolaoResumo[] | null>(null)
  const [atualId, setAtualId] = React.useState<string | null>(() => {
    try {
      return localStorage.getItem(SALVO)
    } catch {
      return null
    }
  })
  const [bolao, setBolao] = React.useState<Bolao | null>(null)
  const [erroLista, setErroLista] = React.useState<string | null>(null)
  const [criando, setCriando] = React.useState(false)

  const carregarLista = React.useCallback(async () => {
    if (!token) return
    try {
      const l = await mega.listar(token)
      setLista(l)
      setErroLista(null)
    } catch (error) {
      setErroLista(mensagem(error))
      setLista((atual) => atual ?? [])
    }
  }, [token])

  React.useEffect(() => {
    void carregarLista()
  }, [carregarLista])

  // O bolão da vez: o que a pessoa abriu por último, senão o mais novo.
  const escolhido = lista?.find((b) => b.id === atualId)?.id ?? lista?.[0]?.id ?? null

  const carregarBolao = React.useCallback(async () => {
    if (!token || !escolhido) return setBolao(null)
    try {
      setBolao(await mega.abrir(token, escolhido))
    } catch {
      setBolao(null)
    }
  }, [token, escolhido])

  React.useEffect(() => {
    void carregarBolao()
  }, [carregarBolao])

  React.useEffect(() => {
    if (!socket) return
    const onMudou = (data: { id?: string }) => {
      void carregarLista()
      if (data?.id && data.id === escolhido) void carregarBolao()
    }
    socket.on('mega:mudou', onMudou)
    return () => {
      socket.off('mega:mudou', onMudou)
    }
  }, [socket, escolhido, carregarLista, carregarBolao])

  const escolher = (id: string) => {
    setAtualId(id)
    try {
      localStorage.setItem(SALVO, id)
    } catch {
      // Lembrar o bolão é conveniência.
    }
  }

  const criar = async (dados: NovoBolao): Promise<string | null> => {
    if (!token) return 'Sem sessão.'
    try {
      const b = await mega.criar(token, dados)
      escolher(b.id)
      setBolao(b)
      await carregarLista()
      return null
    } catch (error) {
      return mensagem(error)
    }
  }

  const subtitulo = bolao
    ? bolao.status === 'conferido'
      ? 'Resultado conferido'
      : bolao.aceitaEscolha
        ? `Escolha seus números até ${quando(bolao.fechaEm)} · ${contagem(bolao.fechaEm)}`
        : `Sorteio ${quando(bolao.sorteioEm)}`
    : 'Organize o bolão da galera e compre no site oficial da Caixa'

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 items-center gap-3 border-b border-line/70 px-4 py-3 sm:px-6">
        <MegaIcon className="h-8 w-8 shrink-0 text-acid" aria-hidden />
        <div className="min-w-0 flex-1">
          <h1 className="title-brutal text-2xl leading-none">Bolão da Mega</h1>
          <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">{subtitulo}</p>
        </div>
        {lista && lista.length > 0 && (
          <Button type="button" variant="secondary" size="sm" onClick={() => setCriando(true)}>
            <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            <span className="hidden sm:inline">Novo bolão</span>
            <span className="sm:hidden">Novo</span>
          </Button>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-6">
          {erroLista && <p className="rounded-brutal border border-destructive/50 px-3 py-2 text-sm text-destructive">{erroLista}</p>}
          {!lista ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : lista.length === 0 ? (
            <SemBolao onAbrir={() => setCriando(true)} />
          ) : (
            <>
              {lista.length > 1 && (
                <Chips
                  rotulo="Bolões"
                  atual={escolhido ?? ''}
                  onChange={escolher}
                  opcoes={lista.map((b) => ({
                    id: b.id,
                    nome: b.nome,
                    extra: (
                      <span className="text-[11px] opacity-70">
                        {b.status === 'conferido'
                          ? 'conferido'
                          : b.status === 'fechado'
                            ? 'comprando'
                            : b.aceitaEscolha
                              ? `até ${new Date(b.fechaEm).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`
                              : 'prazo acabou'}
                      </span>
                    )
                  }))}
                />
              )}
              {!bolao ? (
                <div className="flex justify-center py-16">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <TelaDoBolao bolao={bolao} onBolao={setBolao} onApagado={() => void carregarLista()} />
              )}
            </>
          )}
        </div>
      </div>

      <FormBolao aberto={criando} onClose={() => setCriando(false)} onSalvar={criar} />
    </div>
  )
}

function SemBolao({ onAbrir }: { onAbrir: () => void }) {
  return (
    <section className="flex flex-col items-center gap-4 rounded-brutal border border-line bg-void/60 px-6 py-10 text-center">
      <MegaIcon className="h-12 w-12 text-acid" aria-hidden />
      <div>
        <h2 className="font-display text-2xl text-foreground">Mega da Virada: R$ 1 bilhão</h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Ninguém abriu o bolão ainda. Abre aí: a galera diz se está dentro, cada um escolhe os números e a tela
          monta os carrinhos pra comprar no site da Caixa.
        </p>
      </div>
      <Button type="button" onClick={onAbrir}>
        <Plus className="mr-1.5 h-4 w-4" aria-hidden />
        Abrir o bolão da Virada
      </Button>
      <p className="text-[11.5px] text-muted-foreground">Sorteio 01/01/2027 às 11h · apostas até 22h de 31/12</p>
    </section>
  )
}

// ---------------------------------------------------------------------------
// O bolão aberto
// ---------------------------------------------------------------------------

function TelaDoBolao({
  bolao,
  onBolao,
  onApagado
}: {
  bolao: Bolao
  onBolao: (b: Bolao) => void
  onApagado: () => void
}) {
  const { token, user } = useAuth()
  const [ocupado, setOcupado] = React.useState<string | null>(null)
  const [erro, setErro] = React.useState<{ chave: string; texto: string } | null>(null)
  const [editando, setEditando] = React.useState(false)

  const eu = user?.id ?? ''
  const org = bolao.createdById === eu || user?.role === 'admin'
  const meu = bolao.membros.find((m) => m.userId === eu)
  const dentro = !!meu?.participa
  const passo = passoDoBolao(bolao)

  /** Roda uma escrita: trava o botão, mostra o erro da API, troca o bolão. */
  const agir = async (chave: string, fn: (t: string) => Promise<Bolao | null>): Promise<boolean> => {
    if (!token) return false
    setOcupado(chave)
    setErro(null)
    try {
      const b = await fn(token)
      if (b) onBolao(b)
      return true
    } catch (error) {
      setErro({ chave, texto: mensagem(error) })
      return false
    } finally {
      setOcupado(null)
    }
  }

  const minhaVerba = bolao.orcamento.porPessoa[eu]
  const livre = minhaVerba ? minhaVerba.limite - minhaVerba.gasto : 0

  return (
    <>
      <Placar bolao={bolao} passo={passo} eu={eu} />

      {erro && erro.chave !== 'jogar' && (
        <p role="alert" className="flex items-start gap-2 rounded-brutal border border-destructive/50 px-3 py-2 text-sm text-destructive">
          <span className="flex-1">{erro.texto}</span>
          <button type="button" aria-label="Fechar aviso" onClick={() => setErro(null)}>
            <X className="h-4 w-4" />
          </button>
        </p>
      )}

      {passo === 'escolher' && (
        <MinhaParticipacao bolao={bolao} eu={eu} ocupado={ocupado} agir={agir} />
      )}

      {passo === 'escolher' && dentro && (
        <section>
          <Secao>Escolher meus números</Secao>
          <p className="mb-2 text-[11.5px] text-muted-foreground">
            Suas cotas pagam {reais(minhaVerba?.limite ?? 0)} em jogos; já usou {reais(minhaVerba?.gasto ?? 0)}.
            {livre >= 600 ? ` Cabe mais ${reais(livre)}.` : ' Pra escolher mais, aumente as cotas.'}
          </p>
          <Volante
            livre={livre}
            ocupado={ocupado === 'jogar'}
            erro={erro?.chave === 'jogar' ? erro.texto : null}
            onSalvar={(dezenas) => agir('jogar', (t) => mega.jogar(t, bolao.id, { dezenas }))}
          />
        </section>
      )}

      {passo === 'comprar' && dentro && meu && meu.pagamento !== 'confirmado' && (
        <Pagar bolao={bolao} eu={eu} ocupado={ocupado} agir={agir} />
      )}

      {passo === 'comprar' && bolao.status === 'fechado' && (
        <Compra bolao={bolao} eu={eu} dentro={dentro || org} ocupado={ocupado} agir={agir} />
      )}

      {bolao.resultado && <Resultado bolao={bolao} eu={eu} />}

      <Jogos bolao={bolao} eu={eu} org={org} ocupado={ocupado} agir={agir} />

      <Galera bolao={bolao} eu={eu} org={org} ocupado={ocupado} agir={agir} />

      {org && (
        <Organizador
          bolao={bolao}
          ocupado={ocupado}
          agir={agir}
          onEditar={() => setEditando(true)}
          onApagado={onApagado}
        />
      )}

      <ComoFunciona />

      <FormBolao
        aberto={editando}
        atual={bolao}
        onClose={() => setEditando(false)}
        onSalvar={async (dados) => {
          if (!token) return 'Sem sessão.'
          try {
            onBolao(await mega.editar(token, bolao.id, dados))
            return null
          } catch (error) {
            return mensagem(error)
          }
        }}
      />
    </>
  )
}

type Agir = (chave: string, fn: (t: string) => Promise<Bolao | null>) => Promise<boolean>

// ---------------------------------------------------------------------------
// Placar do topo: prêmio, números e os três passos
// ---------------------------------------------------------------------------

const PASSOS: Array<{ id: Passo; nome: string; curto: string }> = [
  { id: 'escolher', nome: 'Escolher e pagar', curto: 'Escolher' },
  { id: 'comprar', nome: 'Comprar na Caixa', curto: 'Comprar' },
  { id: 'fim', nome: 'Conferir', curto: 'Conferir' }
]

function Placar({ bolao, passo, eu }: { bolao: Bolao; passo: Passo; eu: string }) {
  const o = bolao.orcamento
  const minhas = bolao.membros.find((m) => m.userId === eu && m.participa)?.cotas ?? 0
  const participantes = bolao.membros.filter((m) => m.participa).length
  const idx = PASSOS.findIndex((p) => p.id === passo)
  return (
    <section className="rounded-brutal border border-line bg-void/60 p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-display text-xl leading-tight text-foreground">{bolao.nome}</h2>
          <p className="text-[11.5px] text-muted-foreground">
            {bolao.concurso ? `Concurso ${bolao.concurso} · ` : ''}Sorteio {quando(bolao.sorteioEm)}
          </p>
        </div>
        {bolao.premioReais ? (
          <div className="text-right">
            <p className="font-display text-3xl leading-none text-burn">{reaisGrande(bolao.premioReais)}</p>
            <p className="text-[11.5px] text-muted-foreground">
              {minhas > 0 && o.totalCotas > 0
                ? `sua parte se a sena vier só pra nós: ${reaisGrande(premioDaCota(bolao.premioReais, minhas, o.totalCotas))}`
                : 'prêmio estimado'}
            </p>
          </div>
        ) : null}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Numero rotulo="Na roda" valor={String(participantes)} extra={`${o.totalCotas} ${o.totalCotas === 1 ? 'cota' : 'cotas'} de ${reais(bolao.valorCota, true)}`} />
        <Numero rotulo="Arrecadado" valor={reais(o.arrecadacao, true)} />
        <Numero rotulo="Em jogos" valor={reais(o.custo, true)} extra={`${bolao.jogos.length} ${bolao.jogos.length === 1 ? 'jogo' : 'jogos'}`} />
        <Numero
          rotulo="Saldo"
          valor={reais(o.saldo, true)}
          extra={o.saldo < 0 ? 'falta dinheiro' : o.surpresinhasQueCabem > 0 ? `${o.surpresinhasQueCabem} simples ainda cabem` : 'tudo usado'}
          alerta={o.saldo < 0}
        />
      </dl>

      <ol className="mt-4 flex gap-1" aria-label="Etapas do bolão">
        {PASSOS.map((p, i) => (
          <li
            key={p.id}
            aria-current={i === idx ? 'step' : undefined}
            className={cn(
              'flex min-w-0 flex-1 items-center gap-1.5 rounded-brutal border px-2 py-1.5 text-xs',
              i === idx
                ? 'border-acid/60 bg-acid/10 text-acid'
                : i < idx
                  ? 'border-line text-foreground'
                  : 'border-line/60 text-muted-foreground'
            )}
          >
            {i < idx ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden /> : <span className="font-mono">{i + 1}</span>}
            <span className="truncate sm:hidden">{p.curto}</span>
            <span className="hidden truncate sm:inline">{p.nome}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Numero({ rotulo, valor, extra, alerta }: { rotulo: string; valor: string; extra?: string; alerta?: boolean }) {
  return (
    <div className="rounded-brutal border border-line/70 px-3 py-2">
      <dt className="text-[11.5px] text-muted-foreground">{rotulo}</dt>
      <dd className={cn('font-display text-xl leading-tight', alerta ? 'text-destructive' : 'text-foreground')}>{valor}</dd>
      {extra && <dd className="truncate text-[11.5px] text-muted-foreground">{extra}</dd>}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Tô dentro / tô fora, cotas e Pix
// ---------------------------------------------------------------------------

function MinhaParticipacao({ bolao, eu, ocupado, agir }: { bolao: Bolao; eu: string; ocupado: string | null; agir: Agir }) {
  const meu = bolao.membros.find((m) => m.userId === eu)
  const dentro = !!meu?.participa
  const cotas = meu?.cotas ?? 1
  const confirmado = meu?.pagamento === 'confirmado'

  return (
    <section>
      <Secao>Você vai participar?</Secao>
      <div className="flex flex-col gap-3 rounded-brutal border border-line p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={dentro ? 'default' : 'secondary'}
            size="sm"
            disabled={ocupado === 'participar' || confirmado}
            onClick={() => void agir('participar', (t) => mega.participar(t, bolao.id, true, cotas))}
          >
            {dentro && <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden />}
            Tô dentro
          </Button>
          <Button
            type="button"
            variant={meu && !dentro ? 'destructive' : 'ghost'}
            size="sm"
            disabled={ocupado === 'participar' || confirmado}
            onClick={() => void agir('participar', (t) => mega.participar(t, bolao.id, false))}
          >
            Tô fora
          </Button>
          {dentro && (
            <div className="ml-auto flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Cotas</span>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="h-8 w-8"
                aria-label="Menos uma cota"
                disabled={cotas <= 1 || !!ocupado || confirmado}
                onClick={() => void agir('participar', (t) => mega.participar(t, bolao.id, true, cotas - 1))}
              >
                <Minus className="h-3.5 w-3.5" />
              </Button>
              <span className="w-6 text-center font-display text-xl">{cotas}</span>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="h-8 w-8"
                aria-label="Mais uma cota"
                disabled={cotas >= 10 || !!ocupado || confirmado}
                onClick={() => void agir('participar', (t) => mega.participar(t, bolao.id, true, cotas + 1))}
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
              <span className="font-mono text-sm text-acid-text">{reais(cotas * bolao.valorCota)}</span>
            </div>
          )}
        </div>
        {meu && !dentro && (
          <p className="text-[11.5px] text-muted-foreground">Beleza, você está fora. Mudou de ideia? Dá pra entrar até o bolão fechar.</p>
        )}
        {!meu && <p className="text-[11.5px] text-muted-foreground">Responde aí: quem organiza vê quem ainda não respondeu.</p>}
        {confirmado && <p className="text-[11.5px] text-muted-foreground">Pagamento confirmado. Pra mudar as cotas, fala com quem organiza.</p>}
        {dentro && !confirmado && <Pix bolao={bolao} eu={eu} ocupado={ocupado} agir={agir} />}
      </div>
    </section>
  )
}

function Pix({ bolao, eu, ocupado, agir }: { bolao: Bolao; eu: string; ocupado: string | null; agir: Agir }) {
  const meu = bolao.membros.find((m) => m.userId === eu)
  const [copiado, copiar] = useCopiar()
  if (!meu) return null
  const valor = meu.cotas * bolao.valorCota
  const avisou = meu.pagamento === 'avisou'
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-line/60 pt-3">
      <p className="min-w-0 basis-full text-sm text-foreground sm:basis-auto sm:flex-1">
        Pague <span className="font-mono text-acid-text">{reais(valor)}</span>
        {bolao.pix ? (
          <>
            {' '}no Pix <span className="break-all font-mono">{bolao.pix}</span>
          </>
        ) : (
          ' pra quem organiza (a chave Pix ainda não foi cadastrada)'
        )}
      </p>
      {bolao.pix && (
        <Button type="button" variant="ghost" size="sm" onClick={() => void copiar('pix', bolao.pix!)}>
          {copiado === 'pix' ? <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden /> : <Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden />}
          {copiado === 'pix' ? 'Copiado' : 'Copiar Pix'}
        </Button>
      )}
      <Button
        type="button"
        variant={avisou ? 'ghost' : 'secondary'}
        size="sm"
        disabled={ocupado === 'pagar'}
        onClick={() => void agir('pagar', (t) => mega.pagamento(t, bolao.id, eu, avisou ? 'nao' : 'avisou'))}
      >
        {avisou ? 'Desfazer "já paguei"' : 'Já paguei'}
      </Button>
    </div>
  )
}

/** Quem já está dentro e não teve o pagamento confirmado, fora da fase de escolha. */
function Pagar({ bolao, eu, ocupado, agir }: { bolao: Bolao; eu: string; ocupado: string | null; agir: Agir }) {
  return (
    <section>
      <Secao>Sua cota</Secao>
      <div className="rounded-brutal border border-line p-3">
        <Pix bolao={bolao} eu={eu} ocupado={ocupado} agir={agir} />
      </div>
    </section>
  )
}

function useCopiar(): [string | null, (chave: string, texto: string) => Promise<void>] {
  const [copiado, setCopiado] = React.useState<string | null>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout>>()
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const copiar = async (chave: string, texto: string) => {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(chave)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopiado(null), 1800)
    } catch {
      setCopiado(null)
    }
  }
  return [copiado, copiar]
}

// ---------------------------------------------------------------------------
// Compra: carrinhos de até R$ 500
// ---------------------------------------------------------------------------

function Compra({
  bolao,
  eu,
  dentro,
  ocupado,
  agir
}: {
  bolao: Bolao
  eu: string
  dentro: boolean
  ocupado: string | null
  agir: Agir
}) {
  const { byId } = useMembers()
  const [copiado, copiar] = useCopiar()
  const porId = React.useMemo(() => new Map(bolao.jogos.map((j) => [j.id, j])), [bolao.jogos])
  const total = bolao.carrinhos.length
  const feitos = bolao.carrinhos.filter((c) => c.comprados === c.ids.length).length
  const loterica = bolao.soNaLoterica.map((id) => porId.get(id)).filter((j): j is Jogo => !!j)

  return (
    <section>
      <Secao>Comprar na Caixa</Secao>
      <div className="mb-3 rounded-brutal border border-acid-dark/60 bg-acid/5 p-3 text-sm text-foreground">
        <p>
          Os jogos foram repartidos em <strong>{total} {total === 1 ? 'carrinho' : 'carrinhos'}</strong> de até{' '}
          {reais(TETO_ONLINE_DIA, true)}, que é o teto por dia de cada CPF no site Loterias Online. Cada pessoa que for
          comprar pega um carrinho, abre o site, marca os jogos e paga. Depois, toca em "Comprei".
        </p>
        <p className="mt-1 text-[11.5px] text-muted-foreground">
          O site pede no mínimo {reais(MINIMO_CARRINHO, true)} por compra. As apostas da Virada vão até as 22h de 31/12.
          Guarde o comprovante: é ele que vale na hora de receber.
        </p>
        <Button type="button" size="sm" className="mt-2" onClick={() => openExternal(SITE_CAIXA)}>
          <ExternalLink className="mr-1.5 h-3.5 w-3.5" aria-hidden />
          Abrir o site da Caixa
        </Button>
      </div>

      {total > 0 && (
        <p className="mb-2 text-[11.5px] text-muted-foreground">
          {feitos} de {total} {total === 1 ? 'carrinho comprado' : 'carrinhos comprados'}
        </p>
      )}

      <ol className="flex flex-col gap-2">
        {bolao.carrinhos.map((c, i) => {
          const jogos = c.ids.map((id) => porId.get(id)).filter((j): j is Jogo => !!j)
          const comprado = c.comprados === c.ids.length
          const quem = jogos[0]?.compradoPorId ? byId[jogos[0].compradoPorId]?.displayName : null
          const chave = `carrinho-${i}`
          const meuCarrinho = jogos[0]?.compradoPorId === eu
          return (
            <li key={chave} className={cn('rounded-brutal border p-3', comprado ? 'border-line/60 opacity-80' : 'border-line')}>
              <div className="flex flex-wrap items-center gap-2">
                <ShoppingCart className={cn('h-4 w-4 shrink-0', comprado ? 'text-acid' : 'text-muted-foreground')} aria-hidden />
                <span className="font-display text-lg text-foreground">Carrinho {i + 1}</span>
                <span className="font-mono text-sm text-acid-text">{reais(c.total)}</span>
                <span className="text-[11.5px] text-muted-foreground">
                  {jogos.length} {jogos.length === 1 ? 'jogo' : 'jogos'}
                  {c.total < MINIMO_CARRINHO && ' · abaixo do mínimo do site, junte com outro jogo'}
                </span>
                <span className="ml-auto flex gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void copiar(chave, textoDoCarrinho(i + 1, jogos))}
                  >
                    {copiado === chave ? <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden /> : <Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden />}
                    {copiado === chave ? 'Copiado' : 'Copiar'}
                  </Button>
                  {dentro && (
                    <Button
                      type="button"
                      variant={comprado ? 'ghost' : 'secondary'}
                      size="sm"
                      disabled={ocupado === chave || (comprado && !meuCarrinho && bolao.createdById !== eu)}
                      onClick={() => void agir(chave, (t) => mega.compra(t, bolao.id, c.ids, !comprado))}
                    >
                      {comprado ? 'Desmarcar' : 'Comprei'}
                    </Button>
                  )}
                </span>
              </div>
              {comprado && quem && <p className="mt-1 text-[11.5px] text-acid-text">Comprado por {quem}</p>}
              <ul className="mt-2 flex flex-col gap-1.5">
                {jogos.map((j) => (
                  <li key={j.id}>
                    <Bolas dezenas={j.dezenas} />
                  </li>
                ))}
              </ul>
            </li>
          )
        })}
      </ol>

      {loterica.length > 0 && (
        <div className="mt-3 rounded-brutal border border-burn/60 p-3">
          <p className="text-sm text-foreground">
            {loterica.length === 1 ? 'Este jogo passa' : 'Estes jogos passam'} sozinho{loterica.length === 1 ? '' : 's'} de{' '}
            {reais(TETO_ONLINE_DIA, true)} e só dá pra registrar na lotérica:
          </p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {loterica.map((j) => (
              <li key={j.id} className="flex flex-wrap items-center gap-2">
                <Bolas dezenas={j.dezenas} />
                <span className="font-mono text-xs text-burn">{reais(j.preco)}</span>
                {dentro && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={ocupado === j.id}
                    onClick={() => void agir(j.id, (t) => mega.compra(t, bolao.id, [j.id], !j.compradoPorId))}
                  >
                    {j.compradoPorId ? 'Desmarcar' : 'Comprei'}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Resultado
// ---------------------------------------------------------------------------

function Resultado({ bolao, eu }: { bolao: Bolao; eu: string }) {
  const p = bolao.premiacao
  const ganhou = !!p && p.senas + p.quinas + p.quadras > 0
  const minhas = bolao.membros.find((m) => m.userId === eu && m.participa)?.cotas ?? 0
  return (
    <section className={cn('rounded-brutal border p-4', ganhou ? 'border-burn bg-burn/10' : 'border-line')}>
      <Secao>Resultado</Secao>
      <Bolas dezenas={bolao.resultado ?? []} sorteadas={bolao.resultado} tamanho="md" />
      <p className="mt-3 font-display text-xl text-foreground">
        {p && p.senas > 0
          ? `SENA! ${p.senas} ${p.senas === 1 ? 'aposta acertou' : 'apostas acertaram'} as seis.`
          : ganhou
            ? 'Deu prêmio!'
            : 'Não foi dessa vez.'}
      </p>
      {p && (
        <p className="text-sm text-muted-foreground">
          {p.senas} {p.senas === 1 ? 'sena' : 'senas'} · {p.quinas} {p.quinas === 1 ? 'quina' : 'quinas'} · {p.quadras}{' '}
          {p.quadras === 1 ? 'quadra' : 'quadras'}
          {ganhou && minhas > 0 && ` · você tem ${minhas} de ${bolao.orcamento.totalCotas} cotas do prêmio`}
        </p>
      )}
      {ganhou && (
        <p className="mt-2 text-[11.5px] text-muted-foreground">
          O valor de cada faixa sai no site da Caixa depois do sorteio. Quem comprou o carrinho premiado resgata com o
          comprovante e reparte pelas cotas.
        </p>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Jogos, agrupados por pessoa
// ---------------------------------------------------------------------------

function Jogos({
  bolao,
  eu,
  org,
  ocupado,
  agir
}: {
  bolao: Bolao
  eu: string
  org: boolean
  ocupado: string | null
  agir: Agir
}) {
  const { byId } = useMembers()
  const [copiado, copiar] = useCopiar()
  const grupos = React.useMemo(() => {
    const mapa = new Map<string, Jogo[]>()
    for (const j of bolao.jogos) {
      const chave = j.grupo ? '__grupo' : j.userId
      mapa.set(chave, [...(mapa.get(chave) ?? []), j])
    }
    // Os meus primeiro, o grupo por último.
    return [...mapa.entries()].sort(([a], [b]) => (a === eu ? -1 : b === eu ? 1 : a === '__grupo' ? 1 : b === '__grupo' ? -1 : 0))
  }, [bolao.jogos, eu])

  const podeTirar = (j: Jogo) =>
    !j.compradoPorId && bolao.status !== 'conferido' && (org || (j.userId === eu && !j.grupo && bolao.aceitaEscolha))

  return (
    <section>
      <div className="mb-2 flex items-center gap-2">
        <Secao className="mb-0 flex-1">Jogos do bolão</Secao>
        {bolao.jogos.length > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={() => void copiar('resumo', textoDoResumo(bolao))}>
            {copiado === 'resumo' ? <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden /> : <Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden />}
            {copiado === 'resumo' ? 'Copiado' : 'Copiar pro grupo'}
          </Button>
        )}
      </div>
      {grupos.length === 0 ? (
        <Vazio>Nenhum jogo ainda. Quem está dentro marca os números no volante.</Vazio>
      ) : (
        <div className="flex flex-col gap-3">
          {grupos.map(([chave, jogos]) => {
            const m = chave === '__grupo' ? null : byId[chave]
            const nome = chave === '__grupo' ? 'Jogos do grupo' : chave === eu ? 'Meus jogos' : (m?.displayName ?? 'Alguém')
            const subtotal = jogos.reduce((s, j) => s + j.preco, 0)
            return (
              <div key={chave} className="rounded-brutal border border-line p-3">
                <div className="mb-2 flex items-center gap-2">
                  {chave === '__grupo' ? (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-acid-text">
                      <Shuffle className="h-3.5 w-3.5" aria-hidden />
                    </span>
                  ) : (
                    <UserAvatar
                      userId={chave}
                      src={resolveAssetUrl(m?.avatar)}
                      name={m?.displayName ?? '?'}
                      ringColor={m?.profileColor ?? undefined}
                      className="h-7 w-7"
                    />
                  )}
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">{nome}</span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">
                    {jogos.length} · {reais(subtotal)}
                  </span>
                </div>
                <ul className="flex flex-col gap-1.5">
                  {jogos.map((j) => (
                    <li key={j.id} className="flex flex-wrap items-center gap-2">
                      <Bolas dezenas={j.dezenas} sorteadas={bolao.resultado} />
                      <span className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                        {j.dezenas.length > 6 && <span className="font-mono">{reais(j.preco, true)}</span>}
                        {j.surpresinha && <span>surpresinha</span>}
                        {j.compradoPorId && (
                          <span className="flex items-center gap-0.5 text-acid-text">
                            <Check className="h-3 w-3" aria-hidden />
                            comprado
                          </span>
                        )}
                        {j.conferencia && j.conferencia.acertos.length > 0 && (
                          <span className={cn('font-mono', j.conferencia.acertos.length >= 4 ? 'text-burn' : '')}>
                            {j.conferencia.acertos.length} {j.conferencia.acertos.length === 1 ? 'acerto' : 'acertos'}
                          </span>
                        )}
                      </span>
                      {podeTirar(j) && (
                        <button
                          type="button"
                          aria-label={`Tirar o jogo ${linhaDoJogo(j.dezenas)}`}
                          title="Tirar este jogo"
                          disabled={ocupado === j.id}
                          onClick={() => void agir(j.id, (t) => mega.tirar(t, bolao.id, j.id))}
                          className="alvo-dedo ml-auto rounded-brutal p-1 text-muted-foreground hover:bg-void-light hover:text-destructive"
                        >
                          {ocupado === j.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------
// A galera: quem está dentro, cotas e pagamento
// ---------------------------------------------------------------------------

const PAGAMENTO_ROTULO: Record<Pagamento, string> = {
  nao: 'não pagou',
  avisou: 'disse que pagou',
  confirmado: 'pago'
}

function Galera({
  bolao,
  eu,
  org,
  ocupado,
  agir
}: {
  bolao: Bolao
  eu: string
  org: boolean
  ocupado: string | null
  agir: Agir
}) {
  const { members, byId } = useMembers()
  const dentro = bolao.membros.filter((m) => m.participa)
  const fora = bolao.membros.filter((m) => !m.participa)
  const responderam = new Set(bolao.membros.map((m) => m.userId))
  const faltam = members.filter((m) => !responderam.has(m.id) && m.role !== 'bot')
  const pagos = dentro.filter((m) => m.pagamento === 'confirmado').length

  return (
    <section>
      <Secao>
        Galera · {dentro.length} dentro · {pagos} {pagos === 1 ? 'pago' : 'pagos'}
      </Secao>
      <ul className="flex flex-col gap-1">
        {dentro.map((m) => {
          const membro = byId[m.userId]
          const verba = bolao.orcamento.porPessoa[m.userId]
          const chave = `pag-${m.userId}`
          return (
            <li key={m.userId} className={cn('flex items-center gap-3 rounded-brutal border px-3 py-2', m.userId === eu ? 'border-acid-dark bg-acid/5' : 'border-line/60')}>
              <UserAvatar
                userId={m.userId}
                src={resolveAssetUrl(membro?.avatar)}
                name={membro?.displayName ?? '?'}
                ringColor={membro?.profileColor ?? undefined}
                className="h-8 w-8"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-foreground">
                  {membro?.displayName ?? 'Alguém'}
                  {m.userId === bolao.createdById && <span className="ml-1.5 text-[11.5px] text-acid-text">organiza</span>}
                </p>
                <p className="text-[11.5px] text-muted-foreground">
                  {m.cotas} {m.cotas === 1 ? 'cota' : 'cotas'} · {reais(m.cotas * bolao.valorCota)}
                  {verba && ` · escolheu ${reais(verba.gasto)}`}
                </p>
              </div>
              {org ? (
                <Button
                  type="button"
                  variant={m.pagamento === 'confirmado' ? 'ghost' : 'secondary'}
                  size="sm"
                  disabled={ocupado === chave}
                  title={m.pagamento === 'confirmado' ? 'Desfazer a confirmação' : 'Confirmar que o Pix caiu'}
                  onClick={() =>
                    void agir(chave, (t) => mega.pagamento(t, bolao.id, m.userId, m.pagamento === 'confirmado' ? 'nao' : 'confirmado'))
                  }
                  className={cn(m.pagamento === 'confirmado' && 'text-acid')}
                >
                  {m.pagamento === 'confirmado' ? <Check className="mr-1 h-3.5 w-3.5" aria-hidden /> : null}
                  {m.pagamento === 'confirmado' ? 'Pago' : m.pagamento === 'avisou' ? 'Confirmar Pix' : 'Marcar pago'}
                </Button>
              ) : (
                <span
                  className={cn(
                    'shrink-0 rounded-brutal border px-2 py-0.5 text-[11.5px]',
                    m.pagamento === 'confirmado'
                      ? 'border-acid-dark text-acid-text'
                      : m.pagamento === 'avisou'
                        ? 'border-burn/60 text-burn'
                        : 'border-line text-muted-foreground'
                  )}
                >
                  {PAGAMENTO_ROTULO[m.pagamento]}
                </span>
              )}
            </li>
          )
        })}
      </ul>
      {(fora.length > 0 || faltam.length > 0) && (
        <p className="mt-2 text-[11.5px] text-muted-foreground">
          {fora.length > 0 && `Fora: ${fora.map((m) => byId[m.userId]?.displayName ?? 'alguém').join(', ')}. `}
          {faltam.length > 0 && bolao.aceitaEscolha && `Ainda não responderam: ${faltam.map((m) => m.displayName).join(', ')}.`}
        </p>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Painel de quem organiza
// ---------------------------------------------------------------------------

function Organizador({
  bolao,
  ocupado,
  agir,
  onEditar,
  onApagado
}: {
  bolao: Bolao
  ocupado: string | null
  agir: Agir
  onEditar: () => void
  onApagado: () => void
}) {
  const { token } = useAuth()
  const [resultado, setResultado] = React.useState('')
  const [aviso, setAviso] = React.useState<string | null>(null)
  const [confirmaApagar, setConfirmaApagar] = React.useState(false)
  const algumComprado = bolao.jogos.some((j) => j.compradoPorId)
  const naoPagos = bolao.membros.filter((m) => m.participa && m.pagamento !== 'confirmado').length

  const puxarDaCaixa = async () => {
    if (!bolao.concurso) return setAviso('Cadastre o número do concurso (Editar) pra puxar o resultado.')
    setAviso(null)
    try {
      const r = await mega.resultadoCaixa(bolao.concurso)
      if (r.concurso !== bolao.concurso || r.numeros.length !== 6) {
        return setAviso(`A Caixa ainda não publicou o concurso ${bolao.concurso}.`)
      }
      setResultado(linhaDoJogo(r.numeros))
      setAviso(`Concurso ${r.concurso} (${r.dataApuracao}). Confira e toque em "Lançar".`)
    } catch {
      setAviso('A Caixa não respondeu. Digite as dezenas na mão.')
    }
  }

  const dezenas = lerDezenas(resultado)

  return (
    <section>
      <Secao>Quem organiza</Secao>
      <div className="flex flex-col gap-3 rounded-brutal border border-line p-3">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onEditar}>
            <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Editar
          </Button>
          {bolao.status === 'aberto' && (
            <Button
              type="button"
              size="sm"
              disabled={ocupado === 'status' || bolao.jogos.length === 0}
              title={bolao.jogos.length === 0 ? 'Sem jogos ainda' : 'Trava os jogos e monta os carrinhos'}
              onClick={() => void agir('status', (t) => mega.editar(t, bolao.id, { status: 'fechado' }))}
            >
              <Lock className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Fechar e ir pra compra
            </Button>
          )}
          {bolao.status === 'fechado' && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={ocupado === 'status' || algumComprado}
              title={algumComprado ? 'Já tem carrinho comprado' : 'Volta a aceitar jogos (o prazo também precisa estar aberto)'}
              onClick={() => void agir('status', (t) => mega.editar(t, bolao.id, { status: 'aberto' }))}
            >
              <LockOpen className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Reabrir
            </Button>
          )}
          {bolao.status !== 'conferido' && bolao.orcamento.surpresinhasQueCabem > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={ocupado === 'completar'}
              title="O que sobrou no saldo vira apostas simples do grupo"
              onClick={() => void agir('completar', (t) => mega.completar(t, bolao.id))}
            >
              <Shuffle className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Completar com {bolao.orcamento.surpresinhasQueCabem} surpresinha{bolao.orcamento.surpresinhasQueCabem === 1 ? '' : 's'}
            </Button>
          )}
          {!algumComprado &&
            (confirmaApagar ? (
              <span className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="bg-destructive text-destructive-foreground"
                  onClick={() =>
                    void agir('apagar', async (t) => {
                      await mega.apagar(t, bolao.id)
                      onApagado()
                      return null
                    })
                  }
                >
                  Apagar de vez
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmaApagar(false)}>
                  Cancelar
                </Button>
              </span>
            ) : (
              <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmaApagar(true)}>
                <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                Apagar
              </Button>
            ))}
        </div>

        {bolao.status === 'aberto' && !bolao.aceitaEscolha && (
          <p className="text-[11.5px] text-burn">O prazo de escolha passou. Feche o bolão pra montar os carrinhos.</p>
        )}
        {naoPagos > 0 && (
          <p className="text-[11.5px] text-muted-foreground">
            {naoPagos} {naoPagos === 1 ? 'pessoa ainda não teve' : 'pessoas ainda não tiveram'} o Pix confirmado.
          </p>
        )}

        {bolao.status !== 'aberto' && token && (
          <div className="flex flex-col gap-2 border-t border-line/60 pt-3">
            <p className="text-sm text-foreground">Resultado do sorteio</p>
            <div className="flex flex-wrap gap-2">
              <Input
                value={resultado}
                onChange={(e) => setResultado(e.target.value)}
                placeholder="As 6 dezenas: 04 10 23 35 41 58"
                aria-label="Dezenas sorteadas"
                className="h-8 max-w-xs text-xs"
              />
              <Button type="button" variant="secondary" size="sm" onClick={() => void puxarDaCaixa()}>
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                Puxar da Caixa
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={dezenas.length !== 6 || ocupado === 'resultado'}
                onClick={() => void agir('resultado', (t) => mega.resultado(t, bolao.id, dezenas))}
              >
                <Trophy className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                Lançar
              </Button>
              {bolao.resultado && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={ocupado === 'resultado'}
                  onClick={() => void agir('resultado', (t) => mega.resultado(t, bolao.id, null))}
                >
                  Tirar resultado
                </Button>
              )}
            </div>
            {aviso && <p className="text-[11.5px] text-muted-foreground">{aviso}</p>}
          </div>
        )}
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Como funciona (o que foi pesquisado sobre bolão da Mega)
// ---------------------------------------------------------------------------

function ComoFunciona() {
  return (
    <details className="rounded-brutal border border-line/70 p-3 text-sm text-muted-foreground">
      <summary className="cursor-pointer text-foreground">Como funciona e regras da Caixa</summary>
      <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5">
        <li>
          Cada cota dá direito a escolher jogos até o valor dela. Aposta simples (6 dezenas) custa R$ 6; com 7 dezenas
          custa R$ 42 (7 apostas), com 8 custa R$ 168. Dá pra marcar até 20 dezenas.
        </li>
        <li>O prêmio é de todo mundo: se qualquer jogo do bolão ganhar, reparte pelo número de cotas.</li>
        <li>
          Sobrou dinheiro? Quem organiza completa com surpresinhas. Se alguém escolher o próprio jogo depois, a
          surpresinha sai pra abrir espaço.
        </li>
        <li>
          <strong className="text-foreground">Site Loterias Online</strong> (loteriasonline.caixa.gov.br): compra mínima de
          R$ 30 e máxima de R$ 500 por dia por CPF. Por isso os carrinhos têm até R$ 500 e mais de uma pessoa pode
          precisar comprar.
        </li>
        <li>
          <strong className="text-foreground">Bolão oficial na lotérica</strong> (alternativa): mínimo de R$ 18 por bolão,
          cota mínima de R$ 7, de 2 a 100 cotas, com recibo para cada cotista. Cota pronta comprada da lotérica pode ter
          tarifa de até 35%.
        </li>
        <li>Mega da Virada 2026: apostas até 22h de 31/12, sorteio em 01/01/2027 às 11h. O prêmio não acumula.</li>
        <li>Quem compra guarda o comprovante: o prêmio é pago a quem apresenta a aposta premiada.</li>
      </ul>
    </details>
  )
}
