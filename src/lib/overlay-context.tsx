import * as React from 'react'

/**
 * Estado das camadas que valem pro app inteiro: modais globais, o visualizador
 * de imagem, o troca-canal rapido e o menu de botao direito nos usuarios.
 *
 * POR QUE AS MODAIS MORAM AQUI: uma modal do Radix ARRANCADA da arvore com ela
 * aberta (em vez de fechada) deixa `pointer-events: none` grudado no <body> — e
 * o app inteiro para de aceitar clique, incluindo os botoes de fechar a janela.
 * Explicacao completa em lib/interaction-guard.ts.
 *
 * Era exatamente o que acontecia:
 *
 *   - o seletor de tela morava dentro do VoiceStage, que sai da tela assim que
 *     a call cai. Uma queda de conexao com o seletor aberto matava o app.
 *   - o editor de perfil morava na SocialPage, que some ao trocar pra aba do
 *     Minecraft.
 *
 * Com o estado aqui, as duas sao renderizadas num ponto da arvore que so
 * desmonta no logout: quem abre so pede a abertura, e fechar e sempre uma
 * transicao de verdade.
 *
 * POR QUE O MENU DE CONTEXTO MORA AQUI: e um menu so, montado uma vez, igual
 * menu de contexto de programa de verdade. A alternativa — um Radix por linha
 * de usuario — colocaria dezenas de menus montados na lista de membros e traria
 * de volta o mesmo risco de camada arrancada quando alguem fica offline com o
 * menu dele aberto.
 */

export interface UserMenuTarget {
  userId: string
  /** Posicao do cursor na hora do clique, em coordenadas de viewport. */
  x: number
  y: number
}

interface OverlayContextValue {
  profileEditorOpen: boolean
  openProfileEditor: () => void
  closeProfileEditor: () => void

  screenPickerOpen: boolean
  openScreenPicker: () => void
  closeScreenPicker: () => void

  /** Imagem aberta em tela cheia (URL ja resolvida). */
  lightbox: string | null
  openLightbox: (url: string) => void
  closeLightbox: () => void

  /** Troca-canal do Ctrl+K. */
  quickSwitcherOpen: boolean
  openQuickSwitcher: () => void
  closeQuickSwitcher: () => void

  /** Lista de atalhos do Ctrl+/. */
  shortcutsOpen: boolean
  toggleShortcuts: () => void
  closeShortcuts: () => void

  userMenu: UserMenuTarget | null
  /** Abre o menu de contexto de um usuario. Ja cancela o menu nativo. */
  openUserMenu: (event: React.MouseEvent, userId: string) => void
  closeUserMenu: () => void

  /**
   * Compositores de cartao (enquete, evento da agenda, "bora?") e a lojinha.
   *
   * Moram aqui pelo mesmo motivo das outras modais: sao abertos do
   * compositor de mensagens (que some ao trocar de aba) e de comandos /barra,
   * e precisam viver num ponto da arvore que nao desmonta.
   */
  pollComposerOpen: boolean
  openPollComposer: () => void
  closePollComposer: () => void

  suggestionComposerOpen: boolean
  openSuggestionComposer: () => void
  closeSuggestionComposer: () => void

  /** Encomenda pra impressora 3D ("/encomendar"). Aberta a todo mundo. */
  printRequestComposerOpen: boolean
  openPrintRequestComposer: () => void
  closePrintRequestComposer: () => void

  eventComposerOpen: boolean
  /** Texto inicial vindo de um comando tipo "/marcar sexta 21h LoL". */
  eventComposerSeed: string | null
  openEventComposer: (seed?: string) => void
  closeEventComposer: () => void

  partyComposerOpen: boolean
  partyComposerSeed: string | null
  openPartyComposer: (seed?: string) => void
  closePartyComposer: () => void

  /** Acender um sinal de fumaça ("entro em 20 min"). */
  smokeComposerOpen: boolean
  openSmokeComposer: () => void
  closeSmokeComposer: () => void

  /**
   * Retrospectiva Murcha. `wrappedYear` existe pra dar pra abrir a de um ano
   * anterior sem inventar outra rota — quem abre pelo menu manda o ano
   * corrente, e em janeiro o botão passa a oferecer o que acabou de fechar.
   */
  wrappedOpen: boolean
  wrappedYear: number
  openWrapped: (year?: number) => void
  closeWrapped: () => void

  shopOpen: boolean
  openShop: () => void
  closeShop: () => void

  /**
   * Banco da Casa (empréstimo, CDB, consórcio). Era painel da coluna da
   * direita; virou modal como a lojinha — três balcões não cabiam em 288px.
   */
  bankOpen: boolean
  openBank: () => void
  closeBank: () => void

  /**
   * Painel de conquistas: o catálogo inteiro de badges, quem tem cada uma e
   * o placar de colecionador. `achievementsFocus` é a badge que abre
   * selecionada — clicar num chip de badge em qualquer lugar cai direto nela.
   */
  achievementsOpen: boolean
  achievementsFocus: string | null
  openAchievements: (badgeId?: string) => void
  closeAchievements: () => void

  /**
   * Pedir música: a busca da jukebox. Camada global porque é aberta do
   * compositor de mensagens (/tocar), da call e da tela de jogar — e porque a
   * música toca fora da tela social, então o painel também precisa existir lá.
   */
  /**
   * Perfil aberto em modal (o id de quem). Null = fechado.
   *
   * Mora aqui, e nao num state ao lado de cada avatar, por dois motivos. O
   * primeiro e o de sempre nesta lista: quem abriu o perfil pode SUMIR — a
   * pessoa sai da call, a mensagem sai da tela, a lista de membros re-renderiza
   * — e uma camada ancorada num componente que desmonta e exatamente o que
   * trava o app (ver lib/interaction-guard.ts). O segundo e que o mesmo perfil
   * e aberto de uns quinze lugares diferentes: um estado so significa que
   * abrir de qualquer um deles da a MESMA tela.
   */
  profileUserId: string | null
  openProfile: (userId: string) => void
  closeProfile: () => void

  musicPanelOpen: boolean
  /** `seed` pré-preenche o campo — é o resto de "/tocar alguma coisa". */
  openMusicPanel: (seed?: string) => void
  closeMusicPanel: () => void
  musicPanelSeed: string | null

  /** Painel admin (convites, membros, cargos, impressora, sons) como camada global. */
  adminOpen: boolean
  openAdmin: () => void
  closeAdmin: () => void

  /** Novidades da versão. Abre sozinho depois de atualizar, e à mão nas configurações. */
  whatsNewOpen: boolean
  openWhatsNew: () => void
  closeWhatsNew: () => void

  /**
   * A conta da hospedagem: quanto custa, quanto cabe a cada um e o Pix.
   *
   * Camada global porque é aberta de dois lugares que vivem em telas
   * diferentes — a faixa do topo e o botão da barra lateral — e porque a
   * faixa SOME assim que a pessoa marca "paguei" lá dentro: uma modal
   * ancorada nela morreria junto com quem a abriu.
   */
  costsOpen: boolean
  openCosts: () => void
  closeCosts: () => void
}

const OverlayContext = React.createContext<OverlayContextValue | null>(null)

export function OverlayProvider({ children }: { children: React.ReactNode }) {
  const [profileEditorOpen, setProfileEditorOpen] = React.useState(false)
  const [screenPickerOpen, setScreenPickerOpen] = React.useState(false)
  const [lightbox, setLightbox] = React.useState<string | null>(null)
  const [quickSwitcherOpen, setQuickSwitcherOpen] = React.useState(false)
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false)
  const [userMenu, setUserMenu] = React.useState<UserMenuTarget | null>(null)
  const [pollComposerOpen, setPollComposerOpen] = React.useState(false)
  const [suggestionComposerOpen, setSuggestionComposerOpen] = React.useState(false)
  const [printRequestComposerOpen, setPrintRequestComposerOpen] = React.useState(false)
  const [eventComposerOpen, setEventComposerOpen] = React.useState(false)
  const [eventComposerSeed, setEventComposerSeed] = React.useState<string | null>(null)
  const [partyComposerOpen, setPartyComposerOpen] = React.useState(false)
  const [partyComposerSeed, setPartyComposerSeed] = React.useState<string | null>(null)
  const [smokeComposerOpen, setSmokeComposerOpen] = React.useState(false)
  const [wrappedOpen, setWrappedOpen] = React.useState(false)
  const [wrappedYear, setWrappedYear] = React.useState(() => new Date().getFullYear())
  const [shopOpen, setShopOpen] = React.useState(false)
  const [bankOpen, setBankOpen] = React.useState(false)
  const [achievementsOpen, setAchievementsOpen] = React.useState(false)
  const [achievementsFocus, setAchievementsFocus] = React.useState<string | null>(null)
  const [profileUserId, setProfileUserId] = React.useState<string | null>(null)
  const [musicPanelOpen, setMusicPanelOpen] = React.useState(false)
  const [musicPanelSeed, setMusicPanelSeed] = React.useState<string | null>(null)
  const [adminOpen, setAdminOpen] = React.useState(false)
  const [whatsNewOpen, setWhatsNewOpen] = React.useState(false)
  const [costsOpen, setCostsOpen] = React.useState(false)

  const openUserMenu = React.useCallback((event: React.MouseEvent, userId: string) => {
    event.preventDefault()
    // Sem isso o clique sobe pra uma linha de fora (um canal de voz, por
    // exemplo) e abre o menu da pessoa errada.
    event.stopPropagation()
    setUserMenu({ userId, x: event.clientX, y: event.clientY })
  }, [])

  /**
   * Atalhos de teclado das camadas.
   *
   * Ficam aqui e nao no hotkeys-context porque nao passam pelo processo main:
   * so valem com a janela em foco e nao devem roubar a tecla do sistema.
   */
  React.useEffect(() => {
    const handle = (event: KeyboardEvent): void => {
      const ctrl = event.ctrlKey || event.metaKey

      if (ctrl && event.code === 'KeyK') {
        event.preventDefault()
        setQuickSwitcherOpen((prev) => !prev)
        return
      }

      // Slash exige Shift em teclado ABNT2; comparar por `key` cobre os dois.
      if (ctrl && (event.key === '/' || event.key === '?')) {
        event.preventDefault()
        setShortcutsOpen((prev) => !prev)
      }
    }

    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [])

  // Na CAPTURA: a foto fica por cima de tudo, então o Esc é dela antes de ser
  // do diálogo de trás, que ainda está com o foco e fecharia no lugar dela.
  React.useEffect(() => {
    if (!lightbox) return
    const handle = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setLightbox(null)
    }
    window.addEventListener('keydown', handle, true)
    return () => window.removeEventListener('keydown', handle, true)
  }, [lightbox])

  const value = React.useMemo<OverlayContextValue>(
    () => ({
      profileEditorOpen,
      openProfileEditor: () => setProfileEditorOpen(true),
      closeProfileEditor: () => setProfileEditorOpen(false),
      screenPickerOpen,
      openScreenPicker: () => setScreenPickerOpen(true),
      closeScreenPicker: () => setScreenPickerOpen(false),
      lightbox,
      openLightbox: (url: string) => setLightbox(url),
      closeLightbox: () => setLightbox(null),
      quickSwitcherOpen,
      openQuickSwitcher: () => setQuickSwitcherOpen(true),
      closeQuickSwitcher: () => setQuickSwitcherOpen(false),
      shortcutsOpen,
      toggleShortcuts: () => setShortcutsOpen((prev) => !prev),
      closeShortcuts: () => setShortcutsOpen(false),
      userMenu,
      openUserMenu,
      closeUserMenu: () => setUserMenu(null),

      pollComposerOpen,
      openPollComposer: () => setPollComposerOpen(true),
      closePollComposer: () => setPollComposerOpen(false),

      suggestionComposerOpen,
      openSuggestionComposer: () => setSuggestionComposerOpen(true),
      closeSuggestionComposer: () => setSuggestionComposerOpen(false),

      printRequestComposerOpen,
      openPrintRequestComposer: () => setPrintRequestComposerOpen(true),
      closePrintRequestComposer: () => setPrintRequestComposerOpen(false),

      eventComposerOpen,
      eventComposerSeed,
      openEventComposer: (seed?: string) => {
        setEventComposerSeed(seed ?? null)
        setEventComposerOpen(true)
      },
      closeEventComposer: () => setEventComposerOpen(false),

      partyComposerOpen,
      partyComposerSeed,
      openPartyComposer: (seed?: string) => {
        setPartyComposerSeed(seed ?? null)
        setPartyComposerOpen(true)
      },
      closePartyComposer: () => setPartyComposerOpen(false),

      smokeComposerOpen,
      openSmokeComposer: () => setSmokeComposerOpen(true),
      closeSmokeComposer: () => setSmokeComposerOpen(false),

      wrappedOpen,
      wrappedYear,
      openWrapped: (year?: number) => {
        setWrappedYear(year ?? new Date().getFullYear())
        setWrappedOpen(true)
      },
      closeWrapped: () => setWrappedOpen(false),

      shopOpen,
      openShop: () => setShopOpen(true),
      closeShop: () => setShopOpen(false),

      bankOpen,
      openBank: () => setBankOpen(true),
      closeBank: () => setBankOpen(false),

      achievementsOpen,
      achievementsFocus,
      openAchievements: (badgeId?: string) => {
        setAchievementsFocus(badgeId ?? null)
        setAchievementsOpen(true)
      },
      closeAchievements: () => setAchievementsOpen(false),

      profileUserId,
      openProfile: (userId: string) => setProfileUserId(userId),
      closeProfile: () => setProfileUserId(null),

      musicPanelOpen,
      musicPanelSeed,
      openMusicPanel: (seed?: string) => {
        setMusicPanelSeed(seed && seed.trim() ? seed.trim() : null)
        setMusicPanelOpen(true)
      },
      closeMusicPanel: () => setMusicPanelOpen(false),

      adminOpen,
      openAdmin: () => setAdminOpen(true),
      closeAdmin: () => setAdminOpen(false),

      whatsNewOpen,
      openWhatsNew: () => setWhatsNewOpen(true),
      closeWhatsNew: () => setWhatsNewOpen(false),

      costsOpen,
      openCosts: () => setCostsOpen(true),
      closeCosts: () => setCostsOpen(false)
    }),
    [
      profileEditorOpen,
      screenPickerOpen,
      lightbox,
      quickSwitcherOpen,
      shortcutsOpen,
      userMenu,
      openUserMenu,
      pollComposerOpen,
      suggestionComposerOpen,
      printRequestComposerOpen,
      eventComposerOpen,
      eventComposerSeed,
      partyComposerOpen,
      partyComposerSeed,
      smokeComposerOpen,
      wrappedOpen,
      wrappedYear,
      shopOpen,
      bankOpen,
      achievementsOpen,
      achievementsFocus,
      profileUserId,
      musicPanelOpen,
      musicPanelSeed,
      adminOpen,
      whatsNewOpen,
      costsOpen
    ]
  )

  return <OverlayContext.Provider value={value}>{children}</OverlayContext.Provider>
}

export function useOverlays(): OverlayContextValue {
  const ctx = React.useContext(OverlayContext)
  if (!ctx) throw new Error('useOverlays must be used within an OverlayProvider')
  return ctx
}

/**
 * Igual ao de cima, mas devolve null fora do provider em vez de estourar.
 *
 * Existe pra o <UserAvatar>, que e um componente de `ui/` e por isso pode ser
 * desenhado em telas que NAO estao dentro do OverlayProvider — o provider so
 * envolve a arvore autenticada, e login, cadastro e a barra de titulo ficam
 * fora dela. Com o `useOverlays` normal, botar um avatar em qualquer uma
 * dessas telas viraria tela branca em vez de um avatar que nao abre perfil.
 */
export function useOverlaysOptional(): OverlayContextValue | null {
  return React.useContext(OverlayContext)
}
