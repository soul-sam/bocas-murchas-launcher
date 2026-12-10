# Esc em camadas empilhadas

Foto ampliada por cima do perfil: o Esc fechava o perfil e deixava a foto. Dois motivos juntos:

- `useFocusTrap` tinha `onEscape` como dependência. Abrir a foto recriava `closeProfile` (mesmo `useMemo`
  do overlay-context), o efeito reiniciava e puxava o foco de volta pro perfil. Hoje o callback vai por ref.
- O `useFocusTrap` escuta na raiz dele e para a propagação, então um Esc ouvido no `window` em fase normal
  nunca chega. A camada de cima que não prende foco (lightbox) precisa escutar na **captura**.

Camada nova que abre por cima do perfil: `createPortal` no `body`, `z-perfil`, `useFocusTrap` próprio e
`stopPropagation` no clique do véu (o clique sobe pela árvore do React, não pela do DOM).
