import { describe, expect, it } from "vitest";
import indice from "../../INDEX.md?raw";
import "../../.github/workflows/ci.yml?raw";
import "../../.husky/pre-commit?raw";

// Guarda do INDEX.md (regra global 7): link quebrado no índice é bug,
// e migration ou tela nova entra no índice no mesmo commit.
// O app não tem tipos do Node, então a lista de arquivos vem do Vite
// (as funções do glob não são chamadas: nada é carregado, só listado).
const arquivos = Object.keys(
  import.meta.glob([
    "/*.{md,json,ts}",
    "/LICENSE",
    "/src/**/*",
    "/supabase/**/*",
    "/e2e/**/*",
    "/docs/**/*",
    "/public/robots.txt",
  ]),
)
  .map((f) => f.slice(1))
  // O glob não lista o próprio arquivo nem pastas com ponto. Estas duas
  // chegam por import `?raw`: se o arquivo sumir, este teste nem carrega.
  .concat("src/test/indice.test.ts", ".github/workflows/ci.yml", ".husky/pre-commit");

const existe = (alvo: string) =>
  alvo.endsWith("/") ? arquivos.some((f) => f.startsWith(alvo)) : arquivos.includes(alvo);

const linksLocais = [...indice.matchAll(/\]\(([^)]+)\)/g)]
  .map((m) => m[1].split("#")[0])
  .filter((alvo) => alvo && !/^[a-z]+:/i.test(alvo));

describe("INDEX.md", () => {
  it("tem links locais", () => {
    expect(linksLocais.length).toBeGreaterThan(0);
  });

  it.each(linksLocais)("o link %s aponta para algo que existe", (alvo) => {
    expect(existe(alvo)).toBe(true);
  });

  it("lista todas as migrations", () => {
    const faltando = arquivos
      .filter((f) => /^supabase\/migrations\/[^/]+\.sql$/.test(f))
      .filter((f) => !indice.includes(f));
    expect(faltando).toEqual([]);
  });

  it("lista todas as telas", () => {
    const faltando = arquivos
      .filter((f) => /^src\/pages\/(financeiro\/|relatorios\/)?[^/]+\.tsx$/.test(f))
      .filter((f) => !indice.includes(f));
    expect(faltando).toEqual([]);
  });
});
