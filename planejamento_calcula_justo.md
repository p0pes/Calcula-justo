# Planejamento do Projeto: **Calcula-justo**

> **Objetivo deste documento:** Especificação completa de produto, identidade visual, arquitetura e execução para desenvolver o portal **Calcula-justo** na pasta `D:\progrmação\programas\Calcula-justo`.

---

## 1. Visão Geral e Estratégia

* **O que é:** Um portal brasileiro de **calculadoras e simuladores utilitários** rápidos, gratuitos, sem cadastro, sem pop-ups invasivos e **100% tradicionais (sem IA rodando em produção)** — custo de servidor e API igual a **R\$ 0**.
* **Estratégia de Produto:**
  * Arquitetura **modular** desde o dia 1, pronta para receber novas calculadoras no futuro (trabalhistas, tributárias, e-commerce/marketplaces, finanças pessoais).
  * **Foco absoluto do MVP (Versão 1):** **1 calculadora principal** extremamente precisa, rápida e transparente: **Comparador CLT vs. PJ / MEI**.
* **Papel das Páginas Principais (Sem Canibalização de SEO):**
  * **Home (`/`):** Abre **direto com a calculadora interativa pronta para uso imediato** (zero cliques extras para quem acessa o domínio), acompanhada de cabeçalho enxuto e uma seção discreta abaixo da dobra com o catálogo de futuras ferramentas (*"Em breve"*).
  * **Página Dedicada (`/clt-vs-pj`):** Reutiliza o mesmo componente da calculadora no topo + traz todo o **conteúdo educativo aprofundado, tabelas comentadas e FAQ estruturado** focado em ranqueamento orgânico para buscas específicas no Google (com `canonical` próprio e metadados dedicados).
* **Aquisição Orgânica e Monetização Limpa:**
  * **SEO técnico:** HTML estático ultraleve, Core Web Vitals nota máxima, URLs semânticas e dados estruturados (`Schema.org` `WebApplication` e `FAQPage`).
  * **Compartilhamento viral/orgânico:** Link de simulação via URL (`query params`) e widget incorporável (`/embed/clt-vs-pj` via `<iframe>`) para blogs e comunidades (`r/brdev`, `r/investimentos`, TabNews).
  * **Monetização planejada sem poluição visual:** Slots reservados fora da zona de digitação (com altura previsível para zero *Layout Shift*), incluindo **card contextual discreto** logo abaixo do resultado (ex.: sugestão de contabilidade online / conta PJ exibida quando o resultado apontar vantagem no PJ) e espaço delimitado entre a calculadora e o artigo educativo para futuro Google AdSense.

---

## 2. Identidade Visual, Logo e Experiência (UX/UI)

### 2.1. Direção Estética: **Editorial Papel / Contábil Moderno**
Inspirado em publicações de jornalismo de dados e documentos financeiros de alta precisão (*Nexo Jornal, The Economist, livros-razão modernos*). O visual foge da aparência genérica de "site cheio de anúncios" e reforça a proposta de **conta aberta no papel, justa e sem letras miúdas**.

* **Paleta de Cores (Tokens Principais):**
  * **Fundo Principal (Papel Quente):** `#F9F7F2`
  * **Superfícies / Cards de Destaque (Papel Puro):** `#FFFFFF`
  * **Superfície Secundária / Blocos Recolhidos:** `#F2EFE9`
  * **Texto Principal (Tinta Carvão):** `#18181B`
  * **Texto Secundário / Rótulos:** `#52525B`
  * **Linhas Divisórias Arquitetônicas (`1px`):** `#D6D3CD` (priorizar bordas finas e precisas em vez de sombras pesadas)
  * **Cor Institucional / Lado CLT (Azul Marinho Profundo):** `#1E3A5F`
  * **Destaque Positivo / Veredito Vencedor (Verde Musgo):** `#2E6F40` (fundo suave `#E9F3EC`)
  * **Acento Editorial / Alertas e Detalhes (Terracota):** `#D95D39` (fundo suave `#FDF0EC`)
* **Tipografia:**
  * **Títulos e Cabeçalho Editorial:** Serifa moderna de alta legibilidade (*Newsreader*, *Instrument Serif* ou *Lora*) combinada com subtítulos limpos.
  * **Interface e Controles:** Sans-serif limpa (*Inter* ou *Plus Jakarta Sans*).
  * **Valores Monetários, Alíquotas e Memória de Cálculo:** Fonte monoespaçada com números tabulares (*IBM Plex Mono* ou *JetBrains Mono* com `tabular-nums`) para alinhamento vertical perfeito de cifras, estilo recibo contábil.
* **Selo de Confiança no Cabeçalho:** Badge discreto estilo carimbo técnico: *"Tabelas Oficiais Vigentes • 100% Gratuito e Local"*.

### 2.2. Identidade da Marca e Logo (Opção A)
* **Símbolo:** **Balança Minimalista + Sinal de Igual (`=`)** — ícone vetorial geométrico em SVG puro onde a haste/pratos horizontais da balança formam o símbolo `=`, unindo os conceitos de **cálculo exato** e **justiça/equilíbrio**.
* **Aplicação:**
  * No cabeçalho: Ícone da balança `=` (em Azul Marinho `#1E3A5F` / Verde Musgo `#2E6F40`) acompanhado do wordmark **Calcula-justo**.
  * **Favicon (`favicon.svg`):** Versão compacta do símbolo da balança `=` sobre fundo papel quente ou marinho para leitura nítida em abas pequenas.

### 2.3. Organização da Interface e UX da Calculadora
1. **Entrada Progressiva (*Simples primeiro, Avançado sob demanda*):**
   * **Visão Inicial Enxuta:** Exibe de imediato apenas os **3 controles essenciais**:
     1. *Salário Bruto CLT (`R$`)* (ou valor alvo no modo reverso);
     2. *Proposta / Faturamento Mensal PJ (`R$`)*;
     3. *Regime Tributário PJ* (MEI, Simples Fator R, Simples Anexo V, Personalizado).
   * **Bloco Expansível ("Ajustar benefícios, saúde, férias e descontos"):** Acordeão logo abaixo dos campos principais, recolhido por padrão para não assustar no celular, mas já inicializado com valores padrão realistas (ex.: contabilidade R\$ 150, 30 dias de descanso PJ/ano, 0 dependentes) e exibindo um resumo curto em linha dos parâmetros ativos (ex.: *"VR R\$ 0 • Contabilidade R\$ 150 • 30 dias férias PJ"*).
2. **Layout Split-Screen + Resumo Fixo (*Sticky*):**
   * **Desktop (≥ 1024px):** Grade de 2 colunas estilo livro-razão. Coluna esquerda com os formulários de entrada; coluna direita `sticky` com o card **"Veredito & Memória de Cálculo"** em papel branco puro (`#FFFFFF`), atualizando instantaneamente a cada tecla digitada.
   * **Mobile (< 1024px):** Fluxo em coluna única com **barra compacta fixa (`sticky`) no rodapé da tela** mostrando o regime vencedor, a diferença líquida mensal (`+ R$ X/mês`) e botão rápido *"Ver conta"* que rola suavemente até o recibo detalhado.

---

## 3. Stack Tecnológica (Performance Máxima & Custo Zero)

* **Framework Principal:** **Astro + TypeScript** (geração 100% estática — zero JavaScript enviado ao navegador para cabeçalho, rodapé, artigos de SEO e páginas institucionais).
* **Interatividade (*Astro Islands*):** **React** hidratado apenas no componente da calculadora (`client:load`), garantindo carregamento instantâneo e excelente pontuação no PageSpeed / Core Web Vitals.
* **Estilização:** **Tailwind CSS** configurado com os tokens da paleta *Editorial Papel*, fontes otimizadas e utilitários de números tabulares.
* **Testes Automatizados:** **Vitest** cobrindo 100% das fórmulas matemáticas, faixas progressivas e casos de borda.
* **Hospedagem:** **Cloudflare Pages** ou **Vercel** (deploy estático gratuito conectado ao GitHub).
* **Persistência:** Zero banco de dados — processamento 100% client-side e estado compartilhável codificado na URL (`query string`).

---

## 4. Arquitetura Escalável do Portal

Estrutura modular separando catálogo, tabelas tributárias oficiais, motores puros de cálculo, componentes visuais e páginas estáticas do Astro:

```text
src/
├── config/
│   ├── calculators.ts          # Catálogo central (id, slug, título, categoria, status: 'active' | 'soon')
│   └── tax-tables.ts           # Tabelas oficiais vigentes (INSS, IRRF, Salário Mínimo, MEI, Simples Nacional)
├── lib/
│   └── calculators/
│       └── clt-vs-pj/
│           ├── engine.ts       # Funções puras (CLT, MEI, Simples Anexo III/V, Fator R, modo reverso)
│           ├── url-state.ts    # Serialização e leitura limpa dos parâmetros na query string
│           ├── types.ts        # Interfaces TypeScript de entrada, saída e memória de cálculo
│           └── engine.test.ts  # Testes unitários Vitest cobrindo todas as faixas e cenários
├── components/
│   ├── brand/
│   │   └── Logo.astro          # Logo SVG (Balança + Igual '=') + variações compactas
│   ├── layout/
│   │   ├── BaseLayout.astro    # Head SEO, JSON-LD, fontes editoriais e fundo #F9F7F2
│   │   ├── Header.astro        # Masthead editorial com logo, navegação e badge "Tabelas Vigentes"
│   │   └── Footer.astro        # Links legais, transparência e aviso de caráter informativo
│   ├── monetization/
│   │   └── ContextualSlot.tsx  # Espaço discreto e reservado para recomendação contextual / futuro AdSense
│   └── calculators/
│       └── clt-vs-pj/
│           ├── CltVsPjCalculator.tsx # Ilha React principal (Split-screen + Mobile sticky bar)
│           ├── EssentialInputs.tsx   # Os 3 campos principais + abas de modo de operação
│           ├── AdvancedAccordion.tsx # Benefícios, saúde, férias PJ, dependentes e FGTS
│           └── LedgerReceipt.tsx     # Card estilo recibo contábil: veredito, barras e memória passo a passo
└── pages/
    ├── index.astro             # Home: Calculadora imediata + vitrine discreta de próximas ferramentas
    ├── clt-vs-pj.astro         # Landing page SEO completa: Calculadora + Guia + Tabelas + FAQ JSON-LD
    ├── embed/
    │   └── clt-vs-pj.astro     # Versão limpa sem header/footer para incorporação via <iframe>
    ├── sobre.astro             # Metodologia, fontes oficiais e transparência das fórmulas
    └── privacidade.astro       # Política de Privacidade (LGPD e requisitos futuros de AdSense)
```

> **Regra obrigatória sobre `tax-tables.ts`:** Antes de fechar os valores numéricos de INSS, IRRF (incluindo desconto simplificado vs. deduções legais, se vigente), salário mínimo e teto/DAS do MEI, o agente deve **consultar as tabelas oficiais vigentes do governo brasileiro** para o ano corrente e documentar fonte oficial e data de referência em comentário no topo do arquivo e na interface.

---

## 5. Especificação Funcional do MVP: Comparador CLT vs. PJ / MEI

### 5.1. Modos de Operação (Abas Superiores)
1. **Comparar Propostas:** *"Tenho uma proposta CLT de R\$ X e uma PJ de R\$ Y — qual compensa mais?"*
2. **Descobrir Valor Equivalente (Modo Reverso):** *"Ganho R\$ X na CLT — quanto preciso cobrar no PJ para manter o mesmo ganho líquido real?"* (e vice-versa: de PJ para CLT equivalente).

### 5.2. Campos Essenciais (Sempre Visíveis)
* **Salário Bruto Mensal CLT (`R$`)** *(ou valor de referência no modo reverso)*
* **Faturamento Bruto Mensal PJ (`R$`)** *(oculto/calculado automaticamente quando no modo reverso CLT → PJ)*
* **Regime Tributário PJ:**
  * **MEI:** DAS mensal fixo + **alerta visual em Terracota (`#D95D39`)** caso o faturamento anual ultrapasse o teto legal do MEI e aviso sobre atividades intelectuais/tecnologia não permitidas no MEI.
  * **Simples Nacional — Otimizado (Fator R ≥ 28% / Anexo III):** Calcula pró-labore de 28% do faturamento, INSS (11% respeitando o teto previdenciário), IRRF sobre o pró-labore (se aplicável) e DAS da empresa pela alíquota efetiva do Anexo III.
  * **Simples Nacional — Anexo V (sem Fator R):** Calcula DAS pela alíquota efetiva do Anexo V + pró-labore mínimo configurável (padrão 1 salário mínimo) com respectivo INSS.
  * **Personalizado:** Campo para alíquota efetiva manual (`%`) caso o usuário já tenha orientação do seu contador.

### 5.3. Campos Avançados (Acordeão *"Ajustar benefícios, saúde e férias"*)
* **Lado CLT:**
  * Benefícios mensais líquidos (VR/VA, auxílio home office, etc. — `R$`)
  * Plano de saúde/odontológico custeado pela empresa (custo equivalente que pagaria por fora — `R$`)
  * Bônus / PLR anual (`R$`, opcional)
  * Número de dependentes para IRRF
  * Toggle: **"Considerar FGTS (8% + provisão) como patrimônio/ganho real?"** (Ativado por padrão, com tooltip explicando por quê)
* **Lado PJ / MEI:**
  * Mensalidade de contabilidade (padrão editável: `R$ 150` para Simples, `R$ 0` para MEI)
  * Custos próprios no PJ (plano de saúde individual/MEI, equipamentos/impostos municipais extras — `R$`)
  * Dias de descanso/férias não remunerados por ano (ex.: `0`, `15`, `20` ou `30 dias` — reduzindo proporcionalmente o ganho médio mensal anualizado do PJ, ou simulando faturamento equivalente a 11 meses trabalhados no ano para comparação justa com férias + 1/3 + 13º da CLT).

### 5.4. Resultados no Card "Veredito & Memória de Cálculo" (Estilo Recibo Editorial)
1. **Tag de Veredito Direto:** Destaque em Verde Musgo (`#2E6F40`) mostrando qual modalidade vence, a **diferença líquida mensal média** (`+ R$ X/mês`) e o **acumulado anual** (`+ R$ Y/ano`).
2. **Comparativo Visual Limpo:** Barras horizontais comparando **CLT (Azul Marinho `#1E3A5F`)** vs. **PJ (Verde Musgo `#2E6F40`)**, decompondo Bruto, Impostos/Descontos, Benefícios/Provisões (13º, 1/3 férias, FGTS) e **Líquido Real Mensalizado**.
3. **Memória de Cálculo Expansível (*"Abrir recibo passo a passo"*):** Tabela monoespaçada detalhando linha por linha (faixas progressivas do INSS, base e dedução do IRRF, pró-labore, alíquota efetiva do Simples/DAS, rateio anual de 13º/férias/FGTS) para auditoria completa pelo usuário.
4. **Ações de Compartilhamento:**
   * **Copiar link desta simulação** (atualiza/copia URL com query params).
   * **Incorporar calculadora (`<iframe>`)** (modal simples copiando o snippet de `/embed/clt-vs-pj`).
5. **Slot Contextual Discreto:** Espaço reservado abaixo das ações para futura recomendação útil (ex.: abertura de empresa/contabilidade quando PJ compensar), mantendo estética editorial sem banners piscantes.

---

## 6. SEO Técnico, Acessibilidade e Conteúdo

* **Conteúdo Editorial em `/clt-vs-pj` (abaixo da calculadora):**
  * Como comparar CLT e PJ do jeito certo (por que olhar apenas o salário mensal na conta bancária engana);
  * O que é o Fator R (28%) no Simples Nacional e quando migrar do Anexo V para o Anexo III;
  * Limites e restrições do MEI (teto anual e CNAEs impedidos);
  * Perguntas Frequentes (FAQ) em acordeão nativo (`<details>/<summary>` — funciona sem JS) com **JSON-LD `FAQPage`** e **`WebApplication`**.
* **Metadados & Indexação:**
  * `title`, `description` e tags `canonical` distintas para `/` e `/clt-vs-pj`;
  * OpenGraph / Twitter Cards com imagem no padrão visual Editorial Papel;
  * Geração automática de `sitemap.xml` e `robots.txt`.

---

## 7. Roteiro de Execução

Executar o desenvolvimento na ordem abaixo, validando cada etapa antes de avançar:

1. **Etapa 1 — Setup Astro + Design System Editorial & Logo:**
   * Inicializar projeto **Astro + React + TypeScript + Tailwind CSS + Vitest**.
   * Configurar fontes editoriais/monoespaçadas, tokens de cor (`#F9F7F2`, `#18181B`, `#1E3A5F`, `#2E6F40`, `#D95D39`, bordas `#D6D3CD`) e criar o componente SVG da **Logo Opção A (Balança `=`)** + `favicon.svg`.
   * Montar `BaseLayout.astro`, `Header.astro`, `Footer.astro` e catálogo `config/calculators.ts`.
2. **Etapa 2 — Tabelas Vigentes e Motor Matemático (`engine.ts`) + Testes:**
   * Consultar e registrar as tabelas tributárias brasileiras vigentes em `config/tax-tables.ts` com fontes e datas.
   * Implementar `engine.ts` e `url-state.ts` (CLT completo com 13º, 1/3 férias, FGTS, INSS progressivo, IRRF; PJ MEI, Simples Fator R Anexo III, Anexo V, Personalizado; rateio de dias de descanso; modo reverso bidirecional).
   * Escrever suíte completa em `engine.test.ts` e validar **100% de aprovação no Vitest**.
3. **Etapa 3 — Interface da Calculadora (UX Progressiva & Split-Screen):**
   * Construir a ilha React `CltVsPjCalculator.tsx` com as abas de modo, os 3 campos essenciais, o acordeão avançado pré-calibrado, o recibo lateral `sticky` no desktop, a barra `sticky` no mobile, o compartilhamento via URL, o slot contextual reservado e a rota `/embed/clt-vs-pj`.
4. **Etapa 4 — Páginas, Conteúdo SEO e Build Final:**
   * Integrar a Home (`/`), a página completa `/clt-vs-pj` com artigo educativo + FAQ JSON-LD, além de `/sobre` e `/privacidade`.
   * Configurar `sitemap.xml` e `robots.txt`, executar `astro check` e `npm run build` sem erros e revisar responsividade e acessibilidade.
