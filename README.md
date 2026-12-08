# MISMECDF — site institucional

Site do Movimento Integrado de Saúde Comunitária do Distrito Federal (mismecdf.com.br).
Este repositório gera um site estático em HTML, CSS e TypeScript. O site é publicado no
**Cloudflare Workers** (Static Assets), e um Worker pequeno atende o formulário de contato.

## Comandos

Use Node 24 (veja `.node-version`).

```bash
npm install
npm run dev         # gera o site e serve em http://localhost:4321 com live reload
npm run build       # gera dist/
npm run preview     # serve só o dist/ (use PORT=xxxx para trocar a porta)
npm run check       # audita o dist/: títulos, descrições, h1, links, imagens, JSON-LD, sitemap e crédito do rodapé
npm run typecheck   # TypeScript do site e do Worker
npm run cf:dev      # roda o Worker localmente com wrangler (testa /api/contato)
npm run deploy      # build + wrangler deploy
```

## Onde editar

| O quê | Onde |
| --- | --- |
| Telefone, endereço, horário, redes, equipe, parceiros, avaliações, vídeos, FAQ, dados do curso | `build/lib/site.ts`, a fonte única de dados |
| Texto de cada página | `src/pages/*.html`. O cabeçalho `<!--- key: value --->` define título, descrição, OG e breadcrumb |
| Cabeçalho, rodapé, botão de WhatsApp, aviso de cookies | `src/partials/` |
| Estilos | `src/css/critical.css` (fica inline e cobre a primeira dobra) e `src/css/main.css` (o resto, carregado de forma assíncrona) |
| Interações | `src/ts/main.ts` e `src/ts/modules/*`. Os módulos pesados só carregam sob demanda |
| Imagens originais | `src/assets/img/`. O build gera AVIF e WebP responsivos |
| Arte de compartilhamento (OG) | `src/assets/og/<página>.png` em 1200×630. O build converte para JPEG |
| Cabeçalhos HTTP e redirecionamentos | `src/static/_headers` e `src/static/_redirects` |
| Formulário de contato (servidor) | `worker/index.ts` |

### Componentes disponíveis nas páginas

O build (`build/lib/render.ts`) troca estas tags por HTML final:

- `<x-img src="…" alt="…" widths="…">`: `<picture>` com AVIF, WebP e dimensões fixas.
- `<x-icon name="…">`: ícone do sprite (Lucide, mais Simple Icons para as marcas).
- `<x-faq set="tci:0,roda">`: perguntas do `site.ts`. Também gera o schema FAQPage.
- Também: `<x-reviews>`, `<x-team>`, `<x-partners>`, `<x-videos>`, `<x-course>`, `<x-pillars>`, `<x-roda-steps>`, `<x-nap>`, `<x-map>`, `<x-contact-form>`, `<x-cta>`, `<x-stats>`, `<x-breadcrumbs>`.
- Links com `data-wa="curso"` (ou `roda`, `instituicao`, `voluntario`, `parceria`, `geral`) viram links do WhatsApp com a mensagem já escrita.
- `{{site.phone}}` e outras chaves do `site.ts` podem ser usadas direto no HTML.

## O que o build faz

- **Imagens:** sharp gera AVIF e WebP em várias larguras, com cache em `.cache/img`. A imagem principal (LCP) recebe preload, as demais usam `loading="lazy"`. Os favicons, os ícones do PWA e o `logo-mismecdf.png` saem de `src/assets/logo-mark.svg`.
- **Fontes:** Young Serif e Atkinson Hyperlegible Next ficam no próprio site, em woff2 com hash. Elas recebem preload e usam fontes reserva com métricas ajustadas, para o texto não pular ao carregar.
- **Vídeos:** os vídeos do YouTube aparecem como capa leve. O player (youtube-nocookie) só carrega no clique. O Google Maps segue a mesma regra.
- **CSS e JS:** lightningcss minifica o CSS. esbuild gera ESM com divisão de código. A página tem modulepreload, Speculation Rules (prerender ao passar o mouse) e View Transitions.
- **Arquivos de SEO:** `sitemap.xml` (com imagens), `robots.txt` (libera buscadores e robôs de IA e bloqueia `/api/`), `llms.txt`, `llms-full.txt` (conteúdo de todas as páginas em Markdown), `manifest.webmanifest`, `humans.txt` e `.well-known/security.txt`.

## SEO, GEO e AEO

- Cada página tem title, description, canonical, Open Graph e Twitter próprios, além de meta geo com as coordenadas da sede.
- O JSON-LD liga tudo num só grafo:
  - `NGO` + `LocalBusiness` com endereço, geo e horário;
  - `WebSite`, `WebPage` e `BreadcrumbList`;
  - `Course` com carga horária e etapas, e `Service` para as rodas gratuitas;
  - `DefinedTerm` para a TCI, `VideoObject` para os vídeos;
  - `FAQPage` gerado das perguntas visíveis, com `speakable` nas respostas.
- O texto foi escrito para responder perguntas diretas, como "o que é TCI?", "quanto custa a roda?" e "quem pode fazer o curso?". Isso ajuda buscadores com IA a citarem o site.
- `_redirects` leva as URLs antigas do WordPress (feeds, sitemaps, categorias, autor, posts de 2022) para as páginas novas.

## Formulário de contato

O formulário envia `POST /api/contato` para o Worker. O Worker:

- valida a origem e o campo isca anti-robô;
- aplica limite de envios por IP;
- limpa os dados e repassa o envio em JSON para um webhook (por exemplo n8n, Make ou um e-mail transacional).

Enquanto não houver webhook configurado, o Worker responde 503 e o site abre o WhatsApp com a mensagem já escrita. Nenhum contato se perde.

Para configurar o webhook:

```bash
npx wrangler secret put CONTACT_WEBHOOK_URL
npx wrangler secret put CONTACT_WEBHOOK_TOKEN   # opcional; o Worker envia como "Authorization: Bearer …"
```

Para testar localmente, copie `.dev.vars.example` para `.dev.vars` e rode `npm run cf:dev`.

## Publicação

- O deploy usa o `wrangler.jsonc`. O Worker se chama `mismecdf`, os arquivos vêm de `dist/` e o build roda antes do deploy.
- **Domínio:** o `wrangler.jsonc` ainda não tem rotas, então o site responde apenas em `*.workers.dev`. Lá ele recebe `X-Robots-Tag: noindex` para não competir com o site atual. Para assumir `mismecdf.com.br`, adicione as rotas abaixo e faça deploy de novo:

  ```jsonc
  "routes": [
    { "pattern": "mismecdf.com.br", "custom_domain": true },
    { "pattern": "www.mismecdf.com.br", "custom_domain": true }
  ]
  ```

  Antes, remova os registros DNS que hoje apontam para o WordPress.
- O cookie de consentimento (LGPD) controla o Google Tag Manager (`GTM-KM53V49`). O GTM só carrega depois que a pessoa clica em "Aceitar".

## Ferramentas

- `tools/3d/roda.py`: script do Blender que gera a ilustração 3D da roda (figuras de mãos dadas) com fundo transparente. Exemplo: `blender -b --factory-startup --python tools/3d/roda.py -- saida.png 35 1600 192`. O render é estático: o site recebe só uma imagem AVIF/WebP leve, sem carregar 3D no navegador.
- `tools/og/og.html`: modelo da arte OG. As instruções para regerar estão no topo do arquivo.

---

Desenvolvido por [P12 Digital](https://p12digital.com.br/).
