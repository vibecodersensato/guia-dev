# Histórico de versões

Todas as mudanças relevantes deste projeto são registradas aqui.

## [Não lançado]

## [2.3.0] - 2026-12-19

### Adicionado

- Novo projeto no catálogo interativo: *Detetive de Dados* (posição 08 da vitrine, entre *Fio do Dia* e *Palavra Secreta*), com cenário noturno investigativo e elemento 3D transparente (lupa de latão e disquete dourado) em WebP, ampliando o acervo para 11 projetos.

### Alterado

- Renumeração automática dos prefixos de categoria (`08` a `11`) nos projetos subsequentes do catálogo para refletir a nova ordem da vitrine.

## [2.2.1] - 2026-12-19

### Corrigido

- Trilha lateral de navegação no computador (`> 1100px`): agora permanece recolhida mostrando códigos e marcadores, exibe o nome do item como rótulo flutuante ao passar o cursor ou focar por teclado (com reticências de segurança) e reserva margem direita nas cenas para nunca cobrir o texto dos cartões.
- Suporte a rótulo curto opcional (`navLabel`) no catálogo declarativo para títulos longos na trilha lateral (*GTA 2D* e *Simulador Wi-Fi*), preservando o título completo nos cartões e na navegação mobile.
- Espaçamento dos elementos 3D em telas intermediárias (`769px–1100px`): dimensionamento e centralização no espaço livre real ao lado do cartão para reduzir a sobreposição.
- Fluidez ao retornar rapidamente de painéis inferiores para o *Início* em telas médias e grandes: removidas transições CSS concorrentes com o loop de animação, suavizado o custo de filtros e desfoque na capa com camada GPU dedicada para o avatar, limitado o deslocamento das partículas em saltos longos e ajustado o retorno ao topo para `window.scrollTo({ top: 0 })`.

## [2.2.0] - 2026-12-17

### Adicionado

- Novo projeto no catálogo interativo: *Fio do Dia* (posição 07 da vitrine, após *Torre de Hanói*), com cenário noturno de fios luminosos e elemento 3D transparente em WebP, ampliando o acervo para 10 projetos.

### Corrigido

- Fluidez da rolagem na transição da capa inicial para o primeiro projeto em telas grandes: removidas transições CSS concorrentes com o loop de animação, unificada a saída da capa e o crossfade dos fundos com curva *smoothstep* e reduzido o custo gráfico em monitores HiDPI.

## [2.1.0] - 2026-12-16

### Adicionado

- Novo projeto no catálogo interativo: *GTA: Missão Vibe Coding* (posição 01 da vitrine), com cenário aéreo noturno exclusivo e elemento 3D transparente em WebP, ampliando o acervo para 9 projetos.
- Painel informativo do *Urdume* posicionado automaticamente no meio da lista de projetos, com logo em WebP, breve explicação editorial, entrada própria na navegação rápida (`UR`) e vídeo incorporado sob demanda com privacidade aprimorada (`youtube-nocookie.com`) e link direto para o YouTube.
- Testes automatizados (`node --test`) cobrindo a montagem da timeline com painel intermediário, validação de identificadores/URLs de vídeo e política CSP.

### Alterado

- Sincronização dos índices de cena entre a interface, a navegação rápida e o motor gráfico Canvas 2D para suportar painéis intermediários sem afetar a alternância visual nem as transições de fundo dos projetos.
- Política de segurança (`Content-Security-Policy`) atualizada para autorizar apenas a miniatura (`i.ytimg.com`) e o player incorporado sob demanda (`youtube-nocookie.com`).

## [2.0.0] - 2026-12-16

### Adicionado

- Novo projeto no catálogo interativo: *Horta Encantada* (posição 02 da vitrine), com cenário noturno exclusivo e elemento 3D transparente em WebP, ampliando o acervo para 8 projetos.
- Trilha lateral de navegação rápida no computador exibindo número e nome da cena ativa (expandindo todas as cenas ao passar o mouse ou focar pelo teclado).
- Pílula flutuante na base da tela em tablets e celulares com índice e nome da cena atual, abrindo uma lista rápida acessível por toque e teclado.
- Suíte de testes automatizados (`node --test`) validando o catálogo, os ativos otimizados em WebP e o carregamento progressivo.

### Alterado

- Refinamento do layout parallax em três faixas responsivas: composição centralizada e equilibrada no computador (com amplas margens laterais para o cenário em telas largas e normalização proporcional dos elementos 3D), duas colunas dedicadas em tablets e coluna única fluida no celular com o elemento visual integrado no fluxo acima do texto.
- Otimização de todas as imagens do portfólio para WebP (redução de ~94% no peso total dos ativos) e carregamento progressivo liberando a capa assim que os ativos iniciais carregam.
- Otimização do motor gráfico e modo visual leve para celulares: cache de métricas por frame, vinheta e sombra pré-renderizadas, densidade adaptativa de partículas e resolução, pausa automática em aba inativa, suporte a `prefers-reduced-motion` e sincronização precisa da transição dos fundos.

## [1.1.0] - 2026-12-16

### Adicionado

- Três novos projetos no catálogo interativo (*Tamanho Real*, *Palavra Secreta* e *Quadro Vivo*), com cenários exclusivos, elementos 3D transparentes e abertura direta em nova aba, ampliando o acervo de 4 para 7 projetos.
- Link de acesso rápido ao site publicado no topo do `README.md`.

### Alterado

- Reorganização da sequência de exibição dos projetos na vitrine e atualização dos links públicos no catálogo e na documentação.

## [1.0.9] - 2026-12-16

### Adicionado

- Portfólio público *GuIA do Desenvolvedor Moderno* com tela de carregamento, capa interativa com atalho para contatos e catálogo dinâmico de projetos (*GuanaBoy*, *Timeline Tech*, *Torre de Hanói* e *Simulador de Wi-Fi*).
- Motor gráfico em tela cheia com fundos por projeto, partículas atmosféricas, elementos visuais em destaque e navegação por barra de progresso e pontos laterais adaptada a computador e celular.
- Seção de encerramento com canais oficiais (YouTube, Instagram, GitHub e Outros), página de endereço não encontrado (`404.html`) e página de diagnóstico (`test.html`).
- Documentação pública atualizada no `README.md` com público-alvo, tecnologias, estrutura do projeto e comandos para execução local.
