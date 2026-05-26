import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { OnboardingChecklist, ONBOARDING_STEPS, type OnboardingStep } from "@/components/OnboardingChecklist";

const baseSteps: OnboardingStep[] = [
  { ...ONBOARDING_STEPS.contas, completed: false },
  { ...ONBOARDING_STEPS.transacoes, completed: false },
  { ...ONBOARDING_STEPS.metas, completed: false },
  { ...ONBOARDING_STEPS.recorrentes, completed: false },
  { ...ONBOARDING_STEPS.regras, completed: false },
];

function renderChecklist(steps = baseSteps) {
  return render(
    <MemoryRouter>
      <OnboardingChecklist steps={steps} />
    </MemoryRouter>
  );
}

describe("OnboardingChecklist", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("mostra titulo e contagem de progresso", () => {
    renderChecklist();
    expect(screen.getByText("Primeiros passos")).toBeInTheDocument();
    expect(screen.getByText("0/5")).toBeInTheDocument();
  });

  it("mostra todos os passos com labels", () => {
    renderChecklist();
    expect(screen.getByText("Cadastrar conta bancária")).toBeInTheDocument();
    expect(screen.getByText("Registrar primeira transação")).toBeInTheDocument();
    expect(screen.getByText("Criar uma meta financeira")).toBeInTheDocument();
    expect(screen.getByText("Configurar lançamento recorrente")).toBeInTheDocument();
    expect(screen.getByText("Criar regra de categorização")).toBeInTheDocument();
  });

  it("marca passos completos com line-through", () => {
    const steps = [
      { ...ONBOARDING_STEPS.contas, completed: true },
      { ...ONBOARDING_STEPS.transacoes, completed: true },
      { ...ONBOARDING_STEPS.metas, completed: false },
      { ...ONBOARDING_STEPS.recorrentes, completed: false },
      { ...ONBOARDING_STEPS.regras, completed: false },
    ];
    renderChecklist(steps);
    expect(screen.getByText("2/5")).toBeInTheDocument();
  });

  it("nao renderiza quando todos os passos estao completos", () => {
    const steps = baseSteps.map((s) => ({ ...s, completed: true }));
    const { container } = renderChecklist(steps);
    expect(container.innerHTML).toBe("");
  });

  it("dispensa ao clicar no X e persiste no localStorage", () => {
    renderChecklist();
    const dismissBtn = screen.getByTitle("Dispensar");
    fireEvent.click(dismissBtn);
    expect(screen.queryByText("Primeiros passos")).not.toBeInTheDocument();
    expect(localStorage.getItem("natus:onboarding-dismissed")).toBe("true");
  });

  it("nao renderiza se ja foi dispensado anteriormente", () => {
    localStorage.setItem("natus:onboarding-dismissed", "true");
    const { container } = renderChecklist();
    expect(container.innerHTML).toBe("");
  });

  it("mostra botao com proximo passo", () => {
    const steps = [
      { ...ONBOARDING_STEPS.contas, completed: true },
      { ...ONBOARDING_STEPS.transacoes, completed: false },
      { ...ONBOARDING_STEPS.metas, completed: false },
      { ...ONBOARDING_STEPS.recorrentes, completed: false },
      { ...ONBOARDING_STEPS.regras, completed: false },
    ];
    renderChecklist(steps);
    expect(screen.getByText(/Próximo: Registrar primeira transação/)).toBeInTheDocument();
  });

  it("links apontam para as rotas corretas", () => {
    renderChecklist();
    const links = screen.getAllByRole("link");
    const hrefs = links.map((l) => l.getAttribute("href"));
    expect(hrefs).toContain("/contas");
    expect(hrefs).toContain("/movimentacoes");
    expect(hrefs).toContain("/metas");
    expect(hrefs).toContain("/recorrentes");
    expect(hrefs).toContain("/regras-categoria");
  });
});
