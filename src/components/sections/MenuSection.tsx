import { site } from '../../content/site'
import { Button } from '../ui/Button'
import { DemoTag } from '../ui/DemoTag'
import { FlameEmblem } from '../ui/FlameEmblem'
import { DrawLine, Reveal, SplitLines } from '../ui/Reveal'

/** Linhas pautadas da "folha" do cardápio — detalhe gráfico, sem itens. */
const RULED_LINES = [0, 1, 2, 3, 4]

/**
 * Cardápio: espaço reservado para o cardápio oficial.
 * Nenhum prato, preço ou promoção é exibido nesta versão.
 */
export function MenuSection() {
  return (
    <section id="cardapio" className="relative overflow-hidden bg-umber py-24 sm:py-32 lg:py-40">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/[0.07] blur-3xl"
      />

      <div className="container-x relative">
        <div className="mx-auto max-w-3xl text-center">
          <div className="flex items-center justify-center gap-4">
            <DrawLine className="w-10" origin="center" />
            <Reveal delay={0.05} y={16}>
              <span className="eyebrow text-gold">{site.menu.eyebrow}</span>
            </Reveal>
            <DrawLine className="w-10" origin="center" />
          </div>

          <h2 className="mt-6 font-display text-display-lg font-medium text-white">
            <SplitLines lines={['Espaço reservado para', 'o cardápio oficial.']} />
          </h2>

          <Reveal delay={0.2} y={20} className="mt-6 flex justify-center">
            <DemoTag>Conteúdo demonstrativo</DemoTag>
          </Reveal>
        </div>

        {/* Folha em branco: o espaço está preparado para receber o cardápio */}
        <Reveal delay={0.25} y={40} className="mx-auto mt-14 max-w-3xl">
          <div className="corner-frame border border-sand/12 bg-coal/45 px-6 py-10 sm:px-12 sm:py-14">
            <div className="flex flex-col items-center text-center">
              <FlameEmblem className="h-11 w-11" />
              <p className="mt-5 font-display text-display-sm font-medium uppercase tracking-[0.3em] text-white">
                {site.brand.name}
              </p>
              <span className="mt-2 text-[10px] font-semibold uppercase tracking-[0.4em] text-gold">
                {site.menu.eyebrow}
              </span>
            </div>

            <div aria-hidden="true" className="mt-10 space-y-6">
              {RULED_LINES.map((line) => (
                <DrawLine key={line} className="w-full" tone="muted" delay={0.35 + line * 0.09} />
              ))}
            </div>

            <p className="mx-auto mt-10 max-w-xl text-center text-sm leading-relaxed text-sand/75 sm:text-base">
              {site.menu.text}
            </p>
            <p className="mt-4 text-center text-xs leading-relaxed text-sand/45">{site.menu.note}</p>
          </div>
        </Reveal>

        <Reveal delay={0.3} y={24} className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button href={site.menu.primaryCta.href} size="lg" icon="arrow" block className="sm:w-auto">
            {site.menu.primaryCta.label}
          </Button>
          <Button href={site.menu.secondaryCta.href} variant="outline" size="lg" block className="sm:w-auto">
            {site.menu.secondaryCta.label}
          </Button>
        </Reveal>
      </div>
    </section>
  )
}
