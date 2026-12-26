import * as React from 'react'
import { Eraser, Loader2, Plus, Shuffle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  MAX_DEZENAS,
  MIN_DEZENAS,
  alternar,
  combinacoes,
  dezena,
  lerDezenas,
  precoDoJogo,
  reais
} from '@/lib/mega-ui'
import { cn } from '@/lib/utils'

/**
 * O VOLANTE — 60 dezenas em 6 linhas de 10, como o papel da lotérica. Marca de
 * 6 a 20; o preço aparece enquanto marca (jogo de 7 já custa R$ 42, e é bom
 * a pessoa ver isso antes de salvar). "Surpresinha" completa o que falta até 6
 * (ou sorteia 6 se estiver vazio); dá pra colar números de qualquer jeito.
 *
 * `livre` é quanto ainda cabe nas cotas da pessoa (ou no saldo do grupo): o
 * botão de salvar só acende se o jogo couber.
 */
export function Volante({
  livre,
  ocupado,
  onSalvar,
  erro,
  rotuloSalvar = 'Salvar jogo'
}: {
  livre: number
  ocupado: boolean
  /** Recusa do servidor na última tentativa (jogo repetido, prazo, verba). */
  erro?: string | null
  onSalvar: (dezenas: number[]) => Promise<boolean>
  rotuloSalvar?: string
}) {
  const [marcadas, setMarcadas] = React.useState<number[]>([])
  const [colar, setColar] = React.useState('')
  const qtd = marcadas.length
  const preco = precoDoJogo(qtd)
  const completo = qtd >= MIN_DEZENAS
  const cabe = completo && preco <= livre

  const surpresinha = () => {
    const alvo = Math.max(MIN_DEZENAS, qtd)
    const novo = new Set(qtd >= MIN_DEZENAS ? [] : marcadas)
    while (novo.size < alvo) novo.add(1 + Math.floor(Math.random() * 60))
    setMarcadas([...novo].sort((a, b) => a - b))
  }

  const salvar = async () => {
    if (!cabe) return
    if (await onSalvar(marcadas)) setMarcadas([])
  }

  const aviso = !completo
    ? `Marque ${MIN_DEZENAS - qtd} ${MIN_DEZENAS - qtd === 1 ? 'dezena' : 'dezenas'} pra fechar um jogo.`
    : !cabe
      ? `Esse jogo custa ${reais(preco)} e só cabem ${reais(Math.max(0, livre))}. Desmarque alguma dezena.`
      : qtd > MIN_DEZENAS
        ? `${qtd} dezenas valem ${combinacoes(qtd).toLocaleString('pt-BR')} apostas simples.`
        : 'Aposta simples.'

  return (
    <div className="flex max-w-xl flex-col gap-3">
      <div
        role="group"
        aria-label="Volante da Mega-Sena"
        className="grid w-full grid-cols-10 gap-1 rounded-brutal border border-line bg-void/60 p-2 sm:gap-1.5 sm:p-3"
      >
        {Array.from({ length: 60 }, (_, i) => i + 1).map((n) => {
          const on = marcadas.includes(n)
          const bloqueada = !on && qtd >= MAX_DEZENAS
          return (
            <button
              key={n}
              type="button"
              aria-pressed={on}
              disabled={bloqueada}
              onClick={() => setMarcadas((m) => alternar(m, n))}
              className={cn(
                'aspect-square rounded-full border font-mono text-xs tabular-nums transition-colors sm:text-sm',
                on
                  ? 'border-acid bg-acid text-void'
                  : 'border-line text-muted-foreground hover:border-acid/60 hover:text-foreground',
                bloqueada && 'opacity-40'
              )}
            >
              {dezena(n)}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-foreground">
            <span className="font-display text-lg">{qtd}</span> de {MIN_DEZENAS} a {MAX_DEZENAS} dezenas
            {completo && <span className="ml-2 font-mono text-acid-text">{reais(preco)}</span>}
          </p>
          <p className={cn('text-[11.5px]', completo && !cabe ? 'text-destructive' : 'text-muted-foreground')}>{aviso}</p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={surpresinha} title="Completa até 6 dezenas, ou sorteia de novo a mesma quantidade">
          <Shuffle className="mr-1.5 h-3.5 w-3.5" aria-hidden />
          Surpresinha
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setMarcadas([])} disabled={qtd === 0}>
          <Eraser className="mr-1.5 h-3.5 w-3.5" aria-hidden />
          Limpar
        </Button>
        <Button type="button" size="sm" onClick={() => void salvar()} disabled={!cabe || ocupado}>
          {ocupado ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden /> : <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden />}
          {rotuloSalvar}
        </Button>
      </div>

      {erro && (
        <p role="alert" className="rounded-brutal border border-destructive/50 px-3 py-2 text-sm text-destructive">
          {erro}
        </p>
      )}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const lidas = lerDezenas(colar)
          if (lidas.length) setMarcadas(lidas)
          setColar('')
        }}
      >
        <Input
          value={colar}
          onChange={(e) => setColar(e.target.value)}
          placeholder="Ou cole os números: 04 10 23 35 41 58"
          aria-label="Colar números"
          className="h-8 text-xs"
        />
        <Button type="submit" variant="secondary" size="sm" disabled={!colar.trim()}>
          Marcar
        </Button>
      </form>
    </div>
  )
}
