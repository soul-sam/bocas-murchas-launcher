import * as React from 'react'
import { BrowserRouter, HashRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/lib/auth-context'
import { McAuthProvider } from '@/lib/mc-auth-context'
import { InstallProvider } from '@/lib/install-context'
import { LaunchProvider } from '@/lib/launch-context'
import { UpdaterProvider } from '@/lib/updater-context'
import { SettingsProvider } from '@/lib/settings-context'
import { ServerStatusProvider } from '@/lib/server-status-context'
import { SocketProvider } from '@/lib/socket-context'
import { isPopout, isWeb, popoutKind } from '@/lib/platform'
import { useVisualViewport } from '@/lib/use-visual-viewport'
import { useWakeLock } from '@/lib/use-wake-lock'
import { FilasProvider } from '@/components/ui/filas'
import { MembersProvider } from '@/lib/members-context'
import { ChatProvider } from '@/lib/chat-context'
import { VoiceProvider, useVoice } from '@/lib/voice-context'
import { SoundboardProvider } from '@/lib/soundboard-context'
import { NudgeProvider, useNudge } from '@/lib/nudge-context'
import { AfkProvider } from '@/lib/afk-context'
import { HotkeysProvider } from '@/lib/hotkeys-context'
import { OverlayProvider, useOverlays } from '@/lib/overlay-context'
import { LayoutProvider, useLayout } from '@/lib/layout-context'
import { ActivityProvider } from '@/lib/activity-context'
import { PartyProvider } from '@/lib/party-context'
import { PokerProvider } from '@/lib/poker-context'
import { FutebolProvider } from '@/lib/futebol-context'
import { FutebolPlayer } from '@/components/futebol/FutebolPlayer'
import { CartasProvider } from '@/lib/cartas-context'
import { BoardProvider } from '@/lib/board-context'
import { SmokeProvider } from '@/lib/smoke-context'
import { ClipProvider } from '@/lib/clip-context'
import { GamificationProvider } from '@/lib/gamification-context'
import { CostsProvider } from '@/lib/costs-context'
import { PendenciasProvider } from '@/lib/pendencias-context'
import { WatchProvider } from '@/lib/watch-context'
import { EmojiProvider } from '@/lib/emoji-context'
import { PrintProvider } from '@/lib/print-context'
import { CargosProvider, useCargos } from '@/lib/cargos-context'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { HomePage } from '@/pages/HomePage'
import { SocialPage } from '@/pages/SocialPage'
import { TitleBar } from '@/components/TitleBar'
import { DeepLink } from '@/components/DeepLink'
import { DesktopSiteNotice } from '@/components/DesktopSiteNotice'
import { AppRail } from '@/components/social/AppRail'
import { NudgeOverlay } from '@/components/social/NudgeOverlay'
import { EggLayer } from '@/components/easter-eggs/EggLayer'
import { SettingsModal } from '@/components/SettingsModal'
import { ProfileEditor } from '@/components/social/ProfileEditor'
import { ScreenSharePicker } from '@/components/social/ScreenSharePicker'
import { UserContextMenu } from '@/components/social/UserContextMenu'
import { RichTextProvider } from '@/components/social/RichText'
import { QuickSwitcher } from '@/components/social/QuickSwitcher'
import { ShortcutsHelp } from '@/components/social/ShortcutsHelp'
import { ImageLightbox } from '@/components/social/ImageLightbox'
import { InterfaceGuardNotice } from '@/components/InterfaceGuardNotice'
import { PollComposer } from '@/components/social/PollComposer'
import { SuggestionComposer } from '@/components/social/SuggestionComposer'
import { PrintRequestComposer } from '@/components/print/PrintRequestComposer'
import { EventComposer } from '@/components/social/EventComposer'
import { PartyComposer } from '@/components/social/PartyComposer'
import { SmokeComposer } from '@/components/social/SmokeComposer'
import { ClipComposer } from '@/components/social/ClipComposer'
import { DropHost } from '@/components/social/DropHost'
import { PartyCallPrompt } from '@/components/social/PartyCallPrompt'
import { BoardInvitePrompt } from '@/components/board/BoardInvitePrompt'
import { MesaVoltaCard } from '@/components/games/MesaVoltaCard'
import { PendenciasChegada } from '@/components/social/PendenciasChegada'
import { OverlayBridge } from '@/lib/overlay-bridge'
import { OverlayFeed } from '@/lib/overlay-feed'
import { MusicHost } from '@/components/social/MusicHost'
import { MusicPanel } from '@/components/social/MusicPanel'
import { ProfileModal } from '@/components/social/ProfileModal'
import { CostShareBanner } from '@/components/social/CostShareBanner'
import { WhatsNewModal } from '@/components/WhatsNewModal'
import { ApprovalModal } from '@/components/print/ApprovalModal'
import { LolFullscreenNotice } from '@/components/LolFullscreenNotice'
import { TooltipProvider } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

/**
 * CARREGADO SOB DEMANDA.
 *
 * Tudo isto entrava no pacote da inicialização (um único index-*.js de
 * ~5,7 MB) e ficava compilado na memória do renderer o dia inteiro, mesmo pra
 * quem nunca abria o pôquer ou a loja. Agora cada um vira um chunk que chega
 * no primeiro uso (docs/memory-audit-2026-10.md, item 2.7). A tela social e
 * o chat continuam no pacote principal: são a primeira coisa que aparece.
 */
const named = <K extends string, M extends Record<K, React.ComponentType<any>>>(
  load: () => Promise<M>,
  key: K
) => React.lazy(() => load().then((m) => ({ default: m[key] })))

const PokerPage = named(() => import('@/pages/PokerPage'), 'PokerPage')
const CartasPage = named(() => import('@/pages/CartasPage'), 'CartasPage')
const BoardPage = named(() => import('@/pages/BoardPage'), 'BoardPage')
const GameHallPage = named(() => import('@/pages/GameHallPage'), 'GameHallPage')
const LolPage = named(() => import('@/pages/LolPage'), 'LolPage')
const FutebolPage = named(() => import('@/pages/FutebolPage'), 'FutebolPage')
const MegaPage = named(() => import('@/pages/MegaPage'), 'MegaPage')
const LinguaPage = named(() => import('@/pages/LinguaPage'), 'LinguaPage')
const NovidadesPage = named(() => import('@/pages/NovidadesPage'), 'NovidadesPage')
const PrintPage = named(() => import('@/pages/PrintPage'), 'PrintPage')
const WrappedModal = named(() => import('@/components/social/WrappedModal'), 'WrappedModal')
const ShopModal = named(() => import('@/components/social/ShopModal'), 'ShopModal')
const AchievementsModal = named(() => import('@/components/social/AchievementsModal'), 'AchievementsModal')
const BankModal = named(() => import('@/components/social/BankModal'), 'BankModal')
const AdminModal = named(() => import('@/components/AdminModal'), 'AdminModal')
const CostsModal = named(() => import('@/components/CostsModal'), 'CostsModal')

/**
 * Modal lazy só monta (e só baixa o chunk) quando abre. Os cinco abaixo já
 * devolviam `null` fechados — então não há animação de saída a perder —, mas
 * montados rodavam os hooks deles (membros, gamificação) a cada mudança.
 */
function WhenOpen({ open, children }: { open: boolean; children: React.ReactNode }) {
  if (!open) return null
  return <React.Suspense fallback={null}>{children}</React.Suspense>
}

/** Rota lazy: enquanto o chunk chega, a área fica vazia (é rápido, vem do disco). */
function RouteFallback() {
  return <div className="h-full w-full" aria-busy="true" />
}

function LoadingSplash() {
  // Sessão salva, mas sem falar com a API: o splash conta que está tentando,
  // senão parece travado (ver auth-context, "Volta da sessão salva").
  const { retrying } = useAuth()
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1">
      {/* Era mono, caixa-alta e espaçado: o "rótulo terminal" que a
          desintoxicação de set/2026 tirou de 182 lugares e que sobreviveu aqui
          por estar num <div>, fora do alcance do lint. Frase é Inter em caixa
          normal; o cursor piscando fica, que é a marca do app. */}
      <p className="text-sm text-muted-foreground">
        Carregando<span className="terminal-cursor" />
      </p>
      {retrying && (
        <p className="text-xs text-muted-foreground">Sem conexão com o servidor, tentando de novo</p>
      )}
    </div>
  )
}

function RedirectIfAuthed({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingSplash />
  if (user) return <Navigate to="/" replace />
  return <>{children}</>
}

/**
 * O ROUTER MUDA POR PLATAFORMA.
 *
 * No Electron o app carrega por `file://` (`loadFile`, que e o caminho de
 * producao), e ali o caminho da URL e o caminho do DISCO: so o hash
 * sobrevive a um recarregamento. Dai o HashRouter.
 *
 * Na web e o contrario. Hash quebra o deep link do push (`/chat?channel=`),
 * nao casa com o `start_url` do manifesto e atrapalha o service worker, que
 * decide o que servir pelo CAMINHO — e o hash nem chega ao servidor.
 *
 * O nginx ja devolve `index.html` pra qualquer rota (fallback do SPA), entao
 * `BrowserRouter` funciona sem mais nada.
 */
const Router = isWeb() ? BrowserRouter : HashRouter

/**
 * Rota que exige permissão de cargo.
 *
 * Esconder o link da barra não basta: a rota `/impressao` (`#/impressao` no
 * Electron) fica no histórico da janela e sobrevive a um logout/login com
 * outra conta — quem já entrou uma vez voltaria pra tela da impressora ao
 * abrir o launcher.
 *
 * Enquanto o catálogo de cargos não chegou a resposta é "espera", não "não":
 * mandar pra home quem TEM o cargo, só porque o fetch não voltou ainda, seria
 * um chute pra fora da tela no meio do caminho.
 */
function RequirePermission({
  permission,
  children
}: {
  permission: string
  children: React.ReactNode
}) {
  const { can, ready } = useCargos()
  const { user } = useAuth()

  if (!ready && user?.role !== 'admin') return <LoadingSplash />
  if (!can(permission)) return <Navigate to="/" replace />
  return <>{children}</>
}

/** Casca autenticada: é ela que treme quando chega um nudge. */
function AuthedShell() {
  const { shaking } = useNudge()
  const { isPhone } = useLayout()
  const location = useLocation()

  // JANELA PRÓPRIA (a mesa de pôquer em outra janela, ver lib/platform):
  // só a tela, sem barra de ícones e sem as camadas do app inteiro. Os
  // providers continuam os mesmos (a mesa precisa de socket, membros,
  // gamificação…); o que não pode existir em dobro — jukebox, sobreposição,
  // ovos, atalhos globais, AFK — se desliga sozinho por `isPopout()`.
  if (isPopout()) {
    const home = `/${popoutKind() ?? 'poker'}`
    if (location.pathname !== home) return <Navigate to={home} replace />
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <React.Suspense fallback={<RouteFallback />}>
          <Outlet />
        </React.Suspense>
        <PopoutOverlays />
      </div>
    )
  }

  return (
    /* No celular a casca deita: conteúdo em cima, barra de ícones no rodapé.
       Os 56px que a barra ocupava DE LADO eram 16% da largura de um aparelho
       de 360px — e ficavam longe do polegar. A ordem do JSX continua a mesma
       (a barra primeiro) porque ela é a navegação: quem chega por teclado ou
       leitor de tela encontra o menu antes do conteúdo. Quem vê, vê embaixo,
       por conta do `flex-col-reverse`. */
    <div
      className={cn(
        'flex min-h-0 flex-1',
        isPhone && 'flex-col-reverse',
        shaking && 'nudge-shake'
      )}
    >
      <AppRail />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <React.Suspense fallback={<RouteFallback />}>
          <Outlet />
        </React.Suspense>
      </div>
      <NudgeOverlay />
      <GlobalOverlays />
    </div>
  )
}

/**
 * As camadas que a janela própria ainda precisa: o perfil de quem está na
 * mesa (clique no avatar), o menu de contexto e a imagem ampliada (GIF de
 * reação). O resto — configurações, lojinha, novidades, banners, jukebox,
 * ovos, ponte da sobreposição — é da janela principal, e em dobro faria
 * barulho duas vezes.
 */
function PopoutOverlays() {
  return (
    <>
      <ProfileModal />
      <UserContextMenu />
      <ImageLightbox />
    </>
  )
}

/**
 * Todas as camadas que valem pro app inteiro, num lugar que só desmonta no
 * logout.
 *
 * O ponto NÃO é organização: uma modal do Radix arrancada da árvore com ela
 * aberta deixa `pointer-events: none` grudado no <body> e o app inteiro para de
 * aceitar clique — inclusive os botões de fechar a janela, que aqui são React.
 * Enquanto o editor de perfil morava na SocialPage e o seletor de tela dentro
 * do VoiceStage, bastava trocar de aba ou a call cair pra travar tudo. Detalhes
 * em lib/interaction-guard.ts e lib/overlay-context.tsx.
 */
function GlobalOverlays() {
  const {
    profileEditorOpen,
    closeProfileEditor,
    shopOpen,
    achievementsOpen,
    bankOpen,
    adminOpen,
    wrappedOpen,
    costsOpen
  } = useOverlays()
  const { connected: inVoice } = useVoice()

  // Em call, a tela do celular não apaga: tela apagada é aba em segundo plano,
  // e aba em segundo plano derruba o vídeo e o assistir junto. Fica AQUI, e
  // não no palco da call, porque o palco some ao trocar pra aba do Minecraft —
  // e a call continua.
  useWakeLock(inVoice)

  return (
    <>
      <SettingsModal />
      {/* Sem tela: conta por que a sobreposicao nao aparece quando o League
          esta em "Tela cheia". Ver components/LolFullscreenNotice. */}
      <LolFullscreenNotice />
      <ProfileEditor open={profileEditorOpen} onClose={closeProfileEditor} />
      <ScreenPickerHost />
      <UserContextMenu />
      {/* Camadas próprias (sem Radix) porque vivem em cima de tudo e não
          podem trancar o <body> — ver lib/interaction-guard.ts. */}
      <QuickSwitcher />
      <ShortcutsHelp />
      <ImageLightbox />
      {/* Perfil de alguém, aberto clicando na foto em qualquer tela. Camada
          própria porque o avatar que abriu some sozinho o tempo todo — quem
          sai da call, a mensagem que rola pra fora. */}
      <ProfileModal />
      {/* Compositores de cartão e lojinha: abertos do compositor de mensagens
          e de comandos de barra, que vivem numa tela que some. */}
      <PollComposer />
      <SuggestionComposer />
      <PrintRequestComposer />
      <EventComposer />
      <PartyComposer />
      <SmokeComposer />
      <WhenOpen open={shopOpen}>
        <ShopModal />
      </WhenOpen>
      <WhenOpen open={achievementsOpen}>
        <AchievementsModal />
      </WhenOpen>
      <WhenOpen open={bankOpen}>
        <BankModal />
      </WhenOpen>
      <WhenOpen open={adminOpen}>
        <AdminModal />
      </WhenOpen>
      {/* Novidades da versão: camada própria (sem Radix) porque pode abrir
          sozinha no primeiro quadro, antes de qualquer clique. */}
      <WhatsNewModal />
      {/* Pedido de autorização de peça (longa ou noturna) pra quem opera a
          impressora: aparece em qualquer tela, como as novidades. */}
      <ApprovalModal />
      {/* Confirmar o clipe: também abre sozinha, disparada por um atalho
          global que funciona com a janela em segundo plano. */}
      <ClipComposer />
      <WhenOpen open={wrappedOpen}>
        <WrappedModal />
      </WhenOpen>
      {/* Banners: drops de admin e "tem gente do grupo no seu lobby". */}
      <DropHost />
      <PartyCallPrompt />
      {/* Convite pra uma partida de xadrez ou dama. */}
      <BoardInvitePrompt />
      {/* "Você está na mesa de ...": volta pra partida de qualquer outra tela. */}
      <MesaVoltaCard />
      {/* "Enquanto você estava fora": agenda, enquete e clipe esperando
          resposta. Ver lib/pendencias-context. */}
      <PendenciasChegada />
      {/* Quanto custa manter isto de pé, e quanto cabe a cada um. A faixa
          some sozinha pra quem já marcou "paguei" no mês. */}
      <CostShareBanner />
      <WhenOpen open={costsOpen}>
        <CostsModal />
      </WhenOpen>
      {/* A sobreposição NÃO é desenhada aqui: ela é outra janela, por cima do
          jogo. Isto é só a ponte que alimenta aquela janela (apostas ao vivo,
          catálogo de sons, estado da call) e executa os cliques que voltam de
          lá — ver lib/overlay-bridge. */}
      <OverlayBridge />
      {/* E as notificações dela: quem entrou na call, ficou online ou
          começou partida. Ver lib/overlay-feed. */}
      <OverlayFeed />
      {/* A jukebox. Mora AQUI, e não no palco da call, porque a música tem que
          continuar quando a pessoa vai pra tela de jogar — que é quando ela
          serve pra alguma coisa. Ver components/social/MusicHost.tsx. */}
      <MusicHost />
      {/* Os ovos escondidos: teclado, relógio e os efeitos que eles tocam.
          Ver components/easter-eggs/EggLayer.tsx. */}
      <EggLayer />
      <MusicPanel />
    </>
  )
}

/**
 * Seletor de tela.
 *
 * Fica num componente próprio só pra o `useVoice()` não subir: o contexto de
 * voz muda a cada mudança de quem está falando, e ninguém quer o diálogo de
 * configurações re-renderizando várias vezes por segundo durante uma conversa.
 */
function ScreenPickerHost() {
  const voice = useVoice()
  const { screenPickerOpen, closeScreenPicker } = useOverlays()

  const close = React.useCallback(() => {
    // Fonte marcada e nunca usada é permissão de captura pendurada.
    void window.bocas.screen.cancelSelection()
    closeScreenPicker()
  }, [closeScreenPicker])

  // Sair da call fecha o seletor: sem call não há o que compartilhar, e deixar
  // a modal aberta em cima de um palco vazio só confunde.
  React.useEffect(() => {
    if (!voice.connected && screenPickerOpen) close()
  }, [voice.connected, screenPickerOpen, close])

  return (
    <ScreenSharePicker
      open={screenPickerOpen}
      onClose={close}
      onConfirm={voice.startScreenShare}
    />
  )
}

/**
 * Rota de layout da área logada.
 *
 * Os providers do social ficam AQUI, num layout com <Outlet />, e não dentro de
 * cada rota. Se estivessem por rota, ir do chat pro Minecraft desmontaria o
 * socket e o LiveKit — ou seja, trocar de aba derrubaria a chamada de voz.
 */
function AuthedLayout() {
  const { user, loading } = useAuth()

  if (loading) return <LoadingSplash />
  if (!user) return <Navigate to="/login" replace />

  return (
    <SocketProvider>
      <MembersProvider>
        {/* Cargos ANTES do chat: é o cargo que decide se `@impressora-murcha`
            fala com você, e a decisão acontece no instante em que a mensagem
            chega — antes de qualquer tela montar. Só precisa de auth e socket,
            que já estão de pé aqui. */}
        <CargosProvider>
        <ChatProvider>
          <VoiceProvider>
            {/* Presença de jogo depende de chat (canais de voz), voz (entrar
                na call do 5-stack) e membros (Riot ID -> pessoa). */}
            <ActivityProvider>
              {/* AFK antes de soundboard/nudge: e o nudge que precisa saber
                  que voce esta fora pra nao te sacudir, e o AFK precisa da
                  voz (falar conta como estar presente). */}
              <AfkProvider>
              <SoundboardProvider>
                <NudgeProvider>
                  {/* Clipes ANTES dos atalhos: o atalho global de clipar chama
                      useClips(), e um provider abaixo do consumidor é um throw
                      na primeira tecla. Ele só precisa de voz e chat, que já
                      estão de pé aqui. */}
                  <ClipProvider>
                  <HotkeysProvider>
                    <OverlayProvider>
                      <LayoutProvider>
                        {/* Emojis do servidor vêm ANTES do RichText, que os
                            desenha. Os outros só precisam de socket/overlays. */}
                        <EmojiProvider>
                          <GamificationProvider>
                            {/* A conta da hospedagem. Só precisa de token, mas
                                fica aqui em cima porque a barra da esquerda
                                (AppRail) mostra o pontinho de "ainda não
                                paguei" — e ela vive dentro do AuthedShell. */}
                            <CostsProvider>
                            {/* Pendências: precisa de socket, AFK (abrir o
                                cartão quando a pessoa volta) e layout (abrir o
                                painel); a barra de ícones mostra o sino. */}
                            <PendenciasProvider>
                            <PartyProvider>
                            {/* Pôquer: espelho das mesas via socket. Precisa de
                                socket, auth e settings (som da vez). Fica acima do
                                AuthedShell porque a barra de ícones mostra "sua
                                vez" e o card do chat lê o saguão. */}
                            <PokerProvider>
                            {/* Truco e cacheta: o mesmo desenho do pôquer, num
                                contexto só pros dois jogos de cartas de mesa. */}
                            <CartasProvider>
                              <BoardProvider>
                              {/* Futebol: time do coração de todo mundo, jogos
                                  ao vivo (rail e tela) e o aviso de gol, que
                                  tem que chegar em qualquer tela. */}
                              <FutebolProvider>
                              <SmokeProvider>
                              <WatchProvider>
                                {/* Índices de @pessoa e #canal montados uma
                                    vez, não uma vez por mensagem na tela. */}
                                <RichTextProvider>
                                  {/* Impressora 3D: só precisa de socket e
                                      token, mas fica aqui pra a fila e a cota
                                      não remontarem ao trocar de aba. */}
                                  <PrintProvider>
                                    {/* Sem tela: leva o toque da
                                        notificacao pra conversa certa. */}
                                    <DeepLink />
                                    <AuthedShell />
                                    {/* Jogo no player continua tocando fora da tela de futebol. */}
                                    {!isPopout() && <FutebolPlayer />}
                                  </PrintProvider>
                                </RichTextProvider>
                              </WatchProvider>
                              </SmokeProvider>
                              </FutebolProvider>
                              </BoardProvider>
                            </CartasProvider>
                            </PokerProvider>
                            </PartyProvider>
                            </PendenciasProvider>
                            </CostsProvider>
                          </GamificationProvider>
                        </EmojiProvider>
                      </LayoutProvider>
                    </OverlayProvider>
                  </HotkeysProvider>
                  </ClipProvider>
                </NudgeProvider>
              </SoundboardProvider>
              </AfkProvider>
            </ActivityProvider>
          </VoiceProvider>
        </ChatProvider>
        </CargosProvider>
      </MembersProvider>
    </SocketProvider>
  )
}

export function App() {
  // Altura visível de verdade (barra do Safari, teclado virtual) numa variável
  // CSS que a `.casca-app` consome. No PC não muda nada.
  useVisualViewport()

  return (
    /**
     * `delayDuration` 350ms: rápido o bastante pra quem foi ler a dica, lento
     * o bastante pra não piscar no caminho do mouse até o botão que a pessoa
     * já sabia qual era. `skipDelayDuration` 300ms faz a fileira de ícones do
     * cabeçalho se comportar como uma barra só — a segunda dica aparece na
     * hora, sem esperar de novo.
     *
     * `disableHoverableContent`: dica não é lugar de pôr o mouse. Sem isso ela
     * fica viva enquanto o ponteiro estiver em cima dela e atrapalha o clique
     * no botão de baixo.
     */
    <TooltipProvider delayDuration={350} skipDelayDuration={300} disableHoverableContent>
    <AuthProvider>
      <SettingsProvider>
        <McAuthProvider>
          <InstallProvider>
            <LaunchProvider>
              <UpdaterProvider>
                <ServerStatusProvider>
                  <Router>
                    {/* `casca-app` no lugar de `h-screen`: 100vh conta a barra
                        de endereço do celular como se ela não existisse, e
                        como nada rola aqui dentro, o compositor ficava embaixo
                        dela. Ver globals.css e lib/use-visual-viewport. */}
                    <FilasProvider>
                    <div className="casca-app flex flex-col overflow-hidden bg-background">
                      <TitleBar />
                      <DesktopSiteNotice />
                      <InterfaceGuardNotice />
                      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
                        <Routes>
                          <Route
                            path="/login"
                            element={
                              <RedirectIfAuthed>
                                <LoginPage />
                              </RedirectIfAuthed>
                            }
                          />
                          <Route
                            path="/register"
                            element={
                              <RedirectIfAuthed>
                                <RegisterPage />
                              </RedirectIfAuthed>
                            }
                          />

                          <Route element={<AuthedLayout />}>
                            <Route path="/" element={<SocialPage />} />
                            {/* Apelido de `/`: a API manda `/chat?channel=`
                                no push, heranca do site antigo. Sem esta
                                linha o link cai no `path="*"` e vira um
                                redirecionamento que perde a query — e com
                                ela o canal. Quem le a query e o DeepLink. */}
                            <Route path="/chat" element={<SocialPage />} />
                            <Route path="/jogos" element={<GameHallPage />} />
                            <Route path="/lol" element={<LolPage />} />
                            <Route path="/futebol" element={<FutebolPage />} />
                            <Route path="/mega" element={<MegaPage />} />
                            <Route path="/lingua" element={<LinguaPage />} />
                            <Route path="/novidades" element={<NovidadesPage />} />
                            <Route path="/xadrez" element={<BoardPage game="chess" />} />
                            <Route path="/dama" element={<BoardPage game="draughts" />} />
                            <Route path="/bilhar" element={<BoardPage game="pool" />} />
                            {/* O pôquer é uma TELA, não um modal: mesa de
                                cartas dentro de janelinha não dá imersão.
                                O estado mora no PokerProvider, acima das
                                rotas, então sair daqui não levanta da mesa. */}
                            <Route path="/poker" element={<PokerPage />} />
                            {/* Truco e cacheta: uma tela cada, a mesma casca. */}
                            <Route path="/truco" element={<CartasPage game="truco" />} />
                            <Route path="/cacheta" element={<CartasPage game="cacheta" />} />
                            <Route
                              path="/impressao"
                              element={
                                <RequirePermission permission="print">
                                  <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                                    <PrintPage />
                                  </div>
                                </RequirePermission>
                              }
                            />
                            <Route
                              path="/jogo"
                              element={
                                <div className="flex-1 overflow-auto">
                                  <HomePage />
                                </div>
                              }
                            />
                          </Route>

                          <Route path="*" element={<Navigate to="/" replace />} />
                        </Routes>
                      </main>
                    </div>
                    </FilasProvider>
                  </Router>
                </ServerStatusProvider>
              </UpdaterProvider>
            </LaunchProvider>
          </InstallProvider>
        </McAuthProvider>
      </SettingsProvider>
    </AuthProvider>
    </TooltipProvider>
  )
}
