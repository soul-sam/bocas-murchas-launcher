import * as React from 'react'
import { Loader2 } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Bolao, NovoBolao } from '@/lib/api-mega'
import { VIRADA_2026, deInputLocal, paraInputLocal, reais } from '@/lib/mega-ui'

/**
 * Abrir ou editar o bolão. Vem preenchido com a Mega da Virada 2026 (concurso
 * 3100, sorteio 01/01 às 11h, fecha 31/12 às 18h — 4 h antes do fim das
 * apostas, pra dar tempo de comprar). Valores em reais na tela, centavos na API.
 */
export function FormBolao({
  aberto,
  onClose,
  atual,
  onSalvar
}: {
  aberto: boolean
  onClose: () => void
  /** Editando: o bolão de agora. Sem ele, é um bolão novo. */
  atual?: Bolao | null
  onSalvar: (dados: NovoBolao) => Promise<string | null>
}) {
  const base = atual ?? null
  const [nome, setNome] = React.useState('')
  const [cota, setCota] = React.useState('')
  const [pix, setPix] = React.useState('')
  const [concurso, setConcurso] = React.useState('')
  const [premio, setPremio] = React.useState('')
  const [fechaEm, setFechaEm] = React.useState('')
  const [sorteioEm, setSorteioEm] = React.useState('')
  const [erro, setErro] = React.useState<string | null>(null)
  const [salvando, setSalvando] = React.useState(false)

  React.useEffect(() => {
    if (!aberto) return
    setErro(null)
    setNome(base?.nome ?? VIRADA_2026.nome)
    setCota(String((base?.valorCota ?? VIRADA_2026.valorCota) / 100))
    setPix(base?.pix ?? '')
    setConcurso(String(base ? (base.concurso ?? '') : VIRADA_2026.concurso))
    setPremio(String(base ? (base.premioReais ?? '') : VIRADA_2026.premioReais))
    setFechaEm(paraInputLocal(base?.fechaEm ?? VIRADA_2026.fechaEm))
    setSorteioEm(paraInputLocal(base?.sorteioEm ?? VIRADA_2026.sorteioEm))
  }, [aberto, base])

  const centavos = Math.round(Number(cota.replace(',', '.')) * 100)

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    const fecha = deInputLocal(fechaEm)
    const sorteio = deInputLocal(sorteioEm)
    if (!nome.trim()) return setErro('Dá um nome pro bolão.')
    if (!Number.isFinite(centavos) || centavos < 600) return setErro('A cota mínima é R$ 6 (uma aposta simples).')
    if (!fecha || !sorteio) return setErro('Preencha o fechamento e o sorteio.')
    const n = concurso.trim() ? Number(concurso) : null
    if (n !== null && (!Number.isInteger(n) || n < 1)) return setErro('Número do concurso inválido.')
    const p = premio.trim() ? Number(premio.replace(/\D/g, '')) : null
    setSalvando(true)
    setErro(null)
    const falha = await onSalvar({
      nome: nome.trim(),
      valorCota: centavos,
      pix: pix.trim() || null,
      concurso: n,
      premioReais: p,
      fechaEm: fecha,
      sorteioEm: sorteio
    })
    setSalvando(false)
    if (falha) setErro(falha)
    else onClose()
  }

  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{base ? 'Editar o bolão' : 'Abrir o bolão'}</DialogTitle>
          <DialogDescription>
            {base
              ? 'Mudou a chave Pix ou o prazo? Ajuste aqui. Quem está no bolão vê na hora.'
              : 'Já vem com a Mega da Virada 2026. Você entra com uma cota e a galera recebe o aviso no chat.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void enviar(e)} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="mega-nome">Nome</Label>
            <Input id="mega-nome" value={nome} maxLength={60} onChange={(e) => setNome(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mega-cota">Valor da cota (R$)</Label>
              <Input
                id="mega-cota"
                inputMode="decimal"
                value={cota}
                onChange={(e) => setCota(e.target.value)}
              />
              <p className="text-[11.5px] text-muted-foreground">
                {Number.isFinite(centavos) && centavos >= 600
                  ? `${Math.floor(centavos / 600)} apostas simples por cota`
                  : 'Mínimo R$ 6'}
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mega-pix">Chave Pix de quem recebe</Label>
              <Input id="mega-pix" value={pix} maxLength={140} placeholder="e-mail, celular ou aleatória" onChange={(e) => setPix(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mega-fecha">Fecha para escolher</Label>
              <Input id="mega-fecha" type="datetime-local" value={fechaEm} onChange={(e) => setFechaEm(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mega-sorteio">Sorteio</Label>
              <Input id="mega-sorteio" type="datetime-local" value={sorteioEm} onChange={(e) => setSorteioEm(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mega-concurso">Concurso</Label>
              <Input id="mega-concurso" inputMode="numeric" value={concurso} onChange={(e) => setConcurso(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mega-premio">Prêmio estimado (R$)</Label>
              <Input id="mega-premio" inputMode="numeric" value={premio} onChange={(e) => setPremio(e.target.value)} />
            </div>
          </div>
          <p className="text-[11.5px] text-muted-foreground">
            As apostas da Virada vão até as 22h de 31/12 (horário de Brasília). Fechar às 18h dá 4 horas pra comprar.
            {base && ` Cota atual: ${reais(base.valorCota)}.`}
          </p>
          {erro && <p className="text-sm text-destructive">{erro}</p>}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={salvando}>
              {salvando && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden />}
              {base ? 'Salvar' : 'Abrir o bolão'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
