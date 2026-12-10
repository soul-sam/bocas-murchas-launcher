# Arrastar no app: ponteiro escutado no window, não HTML5 DnD nem captura

A fila da impressora usava drag-and-drop nativo (HTML5) no mouse e `setPointerCapture` na alça pro
toque. Em 10/12/2026, no launcher, no site e no celular, a alça mostrava a mãozinha e nada se mexia —
duas correções antes (b4247a1, 66d253e) não resolveram. Com Playwright e dados simulados os dois
caminhos FUNCIONAVAM: o Playwright emula o arrasto e não pega a falha da máquina real.

Correção (QueueCard em PrintPage.tsx): um caminho só, igual a `ui/alca.tsx` e `ui/arrastavel.tsx` —
`pointerdown` na alça, `pointermove`/`pointerup`/`pointercancel`/`blur` no `window`, limiar de 4px
(lib/queue-drag.ts, testado), cartãozinho seguindo o cursor por portal. Fila que só muda de ordem
não cancela o arrasto; só a peça arrastada sumir da fila.

Ao fazer outro arrastável: copiar esse padrão. Teste no navegador não prova nada sobre o arrasto
nativo — confira na máquina de verdade.
