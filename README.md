# GuIA do Desenvolvedor Moderno

Vitrine pública e interativa que reúne os projetos práticos da iniciativa *GuIA do Desenvolvedor Moderno*, criada por Gustavo Guanabara para mostrar a iniciantes em programação e tecnologia como utilizar inteligência artificial de forma prática, criativa e responsável em projetos reais.

**[Acesse o site agora mesmo →](https://vibecodersensato.github.io/guia-dev/)**

## Para quem é

- **Iniciantes em tecnologia (alunos e visitantes):** descobrem projetos práticos criados com IA, entendem a proposta de cada um e acessam as demonstrações sem barreiras.
- **Visitantes vindos das redes sociais:** exploram o acervo rapidamente no computador ou celular e chegam aos canais oficiais do criador.
- **Professores e mentores:** encontram uma referência centralizada e confiável de projetos reais para indicar a seus alunos.
- **Mantenedor do acervo:** atualiza e amplia o catálogo de projetos com agilidade, sem precisar alterar a estrutura principal do site.

## Tecnologias

- HTML5 semântico
- CSS3 (Custom Properties, Grid, Flexbox e layout responsivo)
- JavaScript Vanilla (ES6 Modules nativos e Fetch API)
- Canvas 2D API
- JSON declarativo (`data/projects.json`)
- Node.js Test Runner (`node --test`, zero dependências externas)
- GitHub Pages (hospedagem estática)

## Estrutura do projeto

```text
.
├── css/                # Reset e folha de estilos principal com layout responsivo
├── data/               # Catálogo declarativo de conteúdo (capa, projetos, encerramento e canais)
├── images/             # Imagens otimizadas em WebP da capa, emblemas e cenários/elementos dos projetos
├── js/                 # Módulos de carregamento progressivo, física de rolagem, motor 2D e interface
├── tests/              # Testes automatizados nativos (node --test) para catálogo e ativos
├── index.html          # Página principal do portfólio
├── 404.html            # Página de endereço não encontrado com retorno automático ao início
├── test.html           # Página de diagnóstico de integridade do catálogo e dos ativos visuais
└── site.webmanifest    # Manifesto web e ícones do site
```

## Como rodar

### Pré-requisitos

- Navegador web moderno (Chrome, Edge, Firefox ou Safari)
- Python 3 (ou Node.js >= 20) para servir os arquivos via HTTP local e rodar testes automatizados

### Comandos

| Ação | Comando |
|---|---|
| Rodar em desenvolvimento | `python -m http.server 8000` (alternativa: `npx --yes serve .`) |
| Rodar os testes | `node --test` |

## Versão atual

2.0.0. O histórico completo está em [CHANGELOG.md](CHANGELOG.md).

## 🚀 Como Visualizar

Acesse o projeto publicado diretamente através do GitHub Pages configurado na branch `main`:
[https://vibecodersensato.github.io/guia-dev/](https://vibecodersensato.github.io/guia-dev/)

---
Desenvolvido por **Gustavo Guanabara** — *Construindo a próxima geração Dev*.

## Este projeto foi criado com Urdume

<a href="https://github.com/gustavoguanabara/urdume"><picture><source media="(prefers-color-scheme: dark)" srcset="urdume/imgs/urdume-flat-light.png"><img src="urdume/imgs/urdume-flat-dark.png" width="80" align="left" alt="Símbolo do Urdume"></picture></a>

Este projeto foi especificado e construído com o **Urdume**, uma estrutura para criar software conversando com agentes de IA, com a especificação antes do código. O Urdume foi criado pelo professor Gustavo Guanabara, do Curso em Vídeo. [Conheça o Urdume](https://github.com/gustavoguanabara/urdume).

<br clear="left">
