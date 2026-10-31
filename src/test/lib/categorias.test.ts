import { describe, it, expect } from "vitest";
import { blocoDe, ehAssinatura } from "@/lib/categorias";

describe("blocoDe", () => {
  it("classifica nos três blocos", () => {
    expect(blocoDe("Moradia")).toBe("necessidades");
    expect(blocoDe("Restaurantes")).toBe("desejos");
    expect(blocoDe("Investimentos")).toBe("poupanca");
  });
  it("'bar' só como palavra inteira", () => {
    expect(blocoDe("Bar e restaurante")).toBe("desejos");
    expect(blocoDe("Barbearia")).toBe("necessidades");
  });
  it("poupança vence desejo quando a categoria tem os dois", () => {
    expect(blocoDe("Aporte viagem")).toBe("poupanca");
  });
});

describe("ehAssinatura", () => {
  it("reconhece assinatura e streaming", () => {
    expect(ehAssinatura("Streaming")).toBe(true);
    expect(ehAssinatura("Assinaturas")).toBe(true);
    expect(ehAssinatura("Mercado")).toBe(false);
  });
});
