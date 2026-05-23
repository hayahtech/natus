import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EmptyState } from "@/components/EmptyState";

describe("EmptyState", () => {
  it("renderiza título obrigatório", () => {
    render(<EmptyState title="Sem dados" />);
    expect(screen.getByText("Sem dados")).toBeInTheDocument();
  });

  it("renderiza descrição quando passada", () => {
    render(<EmptyState title="Vazio" description="Nada por aqui" />);
    expect(screen.getByText("Nada por aqui")).toBeInTheDocument();
  });

  it("renderiza botão de ação e dispara onClick", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <EmptyState
        title="Vazio"
        action={{ label: "Criar", onClick }}
      />
    );
    await user.click(screen.getByRole("button", { name: /criar/i }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("renderiza ação secundária separadamente", async () => {
    const primary = vi.fn();
    const secondary = vi.fn();
    const user = userEvent.setup();
    render(
      <EmptyState
        title="Vazio"
        action={{ label: "Criar", onClick: primary }}
        secondaryAction={{ label: "Cancelar", onClick: secondary }}
      />
    );
    await user.click(screen.getByRole("button", { name: /cancelar/i }));
    expect(secondary).toHaveBeenCalledOnce();
    expect(primary).not.toHaveBeenCalled();
  });

  it("não renderiza descrição se não passada", () => {
    render(<EmptyState title="Só título" />);
    expect(screen.queryByText(/descrição/i)).not.toBeInTheDocument();
  });
});
