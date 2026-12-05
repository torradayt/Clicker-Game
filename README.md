# Aparecido Mídia — Website institucional

Website institucional premium da **Aparecido Mídia**, operação de gestão de tráfego
pago, marketing e consultoria com atuação em **Mogi Guaçu – SP**.

Este projeto foi desenvolvido como uma experiência completa, pronta para receber os
dados definitivos do negócio. Nenhuma informação não confirmada (resultados, clientes,
biografia, certificações) foi inventada — os espaços para esses conteúdos existem e
estão sinalizados.

> **Nota de identidade:** o logotipo e o sistema visual (paleta grafite/azul-marinho,
> verde-lima, tipografia Space Grotesk + Inter, elementos gráficos de dados) são uma
> **identidade conceitual** desenvolvida para este projeto de apresentação. Não afirma
> ser identidade oficial já utilizada pela empresa.

---

## Como executar

O site é estático (HTML + CSS + JS puro, sem build):

```bash
# qualquer servidor estático funciona
python3 -m http.server 3000 --bind 0.0.0.0
# → http://localhost:3000
```

## Estrutura

```
index.html              # página única completa (hero, serviços, método, resultados,
                        # sobre, FAQ, contato) + SEO + Schema.org
assets/
  css/styles.css        # design system (tokens, componentes, responsivo, a11y)
  js/main.js            # menu, animações, FAQ acessível, formulário honesto
  fonts/                # Space Grotesk + Inter (variáveis, self-hosted, woff2)
  img/og-cover.jpg      # imagem de Open Graph (1200×630)
  favicon.svg           # logotipo/monograma
robots.txt
sitemap.xml
```

## Recursos implementados

- **Mobile-first**, navegação por teclado, skip-link, `aria-*`, foco visível,
  contraste AA e suporte a `prefers-reduced-motion`.
- **SEO local** para Mogi Guaçu: title/description, Open Graph, Twitter Card,
  canonical, `sitemap.xml`, `robots.txt` e JSON-LD (`ProfessionalService`) apenas
  com dados públicos/confirmados.
- **Hero** com painel de campanhas 100% ilustrativo (SVG/CSS) e legenda explícita
  de que não há dados de clientes reais.
- **Metodologia** em timeline horizontal (desktop) / vertical (mobile), apresentada
  como proposta a ser validada pelo responsável.
- **Estudos de caso:** estrutura completa comentada em `index.html`, pronta para
  ativação com dados reais autorizados (bloco marcado com `hidden`).
- **Formulário honesto:** sem integração de envio ativa, o formulário **não finge
  enviar**. Ele valida os campos, mostra estado de carregamento e entrega um
  resumo pronto com ações reais (ligar / copiar).

---

## Checklist de confirmações antes da publicação

| Item | Situação atual | Onde ajustar |
|---|---|---|
| Telefone (19) 98952-5256 | Exibido com aviso de “sujeito à confirmação” | `index.html` (contato, rodapé, JSON-LD, `tel:`) |
| WhatsApp | **Não integrado** — só ativar após confirmar que o número recebe mensagens | `index.html` (seção de contato) |
| Consultoria de gestão | Card visível com selo “sujeita à confirmação de escopo” e **omitida** do JSON-LD | `index.html` (serviços + schema) |
| Domínio oficial | Placeholder `https://aparecidomidia.com.br` | `index.html` (canonical/OG), `sitemap.xml`, `robots.txt` |
| Fotografia + trajetória | Moldura reservada em “Sobre”, sem biografia inventada | `index.html` (seção Sobre) |
| Estudos de caso | Estrutura oculta comentada, aguardando materiais autorizados | `index.html` (seção Resultados) |
| Integração do formulário | Modo preparação (resumo + telefone) | `assets/js/main.js` (handler de `submit`) |

### Como ativar os estudos de caso

1. Em `index.html`, localize o bloco comentado `ESTUDOS DE CASO — ESTRUTURA OCULTA`.
2. Remova os comentários HTML e o atributo `hidden`.
3. Preencha somente dados reais autorizados (objetivo, desafio, estratégia,
   indicadores antes/depois, aprendizados).

### Como ativar o envio real do formulário

Em `assets/js/main.js`, no handler `submit` do `#form-diagnostico`, substituir o
bloco que monta o resumo por uma chamada `fetch` ao endpoint/e-mail definitivo e
tratar sucesso/erro no `#form-status`. Remover também o aviso de “modo de preparação”
em `index.html` (`.form__notice`).

### Publicação

O site é estático e pode ir ao ar em qualquer hospedagem com HTTPS (Vercel, Netlify,
nginx etc.). **Não publicar** antes das confirmações do checklist acima.
