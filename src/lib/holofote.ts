/**
 * Holofote: passa a posição do cursor para o card sob ele (--mx / --my),
 * e o CSS desenha uma luz suave que segue o mouse. Um único listener
 * para a página inteira, limitado a um quadro por vez.
 */
const SELETOR = ".natus-card, [class*='neon-card'], [class*='kpi-']";

export function ligarHolofote(): () => void {
  if (typeof window === "undefined") return () => {};
  if (window.matchMedia("(hover: none)").matches) return () => {};

  let quadro = 0;
  let ultimo: PointerEvent | null = null;

  const aplicar = () => {
    quadro = 0;
    const e = ultimo;
    if (!e || !(e.target instanceof Element)) return;
    const alvo = e.target.closest<HTMLElement>(SELETOR);
    if (!alvo) return;
    const r = alvo.getBoundingClientRect();
    alvo.style.setProperty("--mx", `${e.clientX - r.left}px`);
    alvo.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const mover = (e: PointerEvent) => {
    ultimo = e;
    if (!quadro) quadro = requestAnimationFrame(aplicar);
  };

  window.addEventListener("pointermove", mover, { passive: true });
  return () => {
    window.removeEventListener("pointermove", mover);
    if (quadro) cancelAnimationFrame(quadro);
  };
}
