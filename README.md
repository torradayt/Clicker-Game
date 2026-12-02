# Average Clicker Game

Um jogo idle/clicker em português sobre transformar um canal de garagem em um império de mídia.

## Como jogar

- Clique em **Criar** (ou pressione `Espaço`) para gerar views.
- Conteúdos têm 5% de chance de viralizar e render 10× mais views.
- Compre **equipamentos** para aumentar o valor de cada publicação.
- Contrate uma **equipe** para produzir views automaticamente.
- Desbloqueie conquistas: cada uma concede +5% de produção permanente.
- A equipe continua rendendo por até 4 horas offline, a 50% da produção normal.
- O progresso é salvo automaticamente no navegador.

## Desenvolvimento

Requisitos: Node.js 20.19+ ou 22.12+.

```bash
npm install
npm run dev
```

### Qualidade

```bash
npm test
npm run build
npm run preview
```

O projeto usa JavaScript puro com Vite, sem frameworks e sem serviços externos em execução. A lógica de progressão fica em `src/game.js` e é coberta por testes com o runner nativo do Node.js.

## Publicação

O build estático é gerado em `dist/` e pode ser publicado diretamente na Vercel ou em qualquer hospedagem estática.
