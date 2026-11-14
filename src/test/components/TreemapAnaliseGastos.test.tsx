import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { CustomTreemapContent } from "@/pages/financeiro/AnaliseGastos";

// Regressão: o Recharts chama o content do treemap também para o nó raiz (depth 0),
// que não tem `size`. Formatar esse undefined derrubava a página Análise de Gastos.
const svg = (el: React.ReactElement) => render(<svg>{el}</svg>);

describe("CustomTreemapContent", () => {
  it("não desenha o nó raiz nem quebra quando falta `size`", () => {
    const { container } = svg(
      <CustomTreemapContent depth={0} x={0} y={0} width={500} height={380} name="root" value={1234} />,
    );
    expect(container.querySelector("rect")).toBeNull();
  });

  it("desenha a folha usando `value` calculado pelo gráfico", () => {
    const { container } = svg(
      <CustomTreemapContent depth={1} x={0} y={0} width={200} height={120} name="🏠 Mercado" value={150000} fill="red" />,
    );
    expect(container.querySelector("rect")).not.toBeNull();
    expect(container.textContent).toContain("Mercado");
    expect(container.textContent).toContain("1.500,00");
  });

  it("sem `value` nem `size`, mostra zero em vez de quebrar", () => {
    const { container } = svg(
      <CustomTreemapContent depth={1} x={0} y={0} width={200} height={120} name="Lazer" />,
    );
    expect(container.textContent).toContain("0,00");
  });
});
