import { describe, expect, it } from "vitest";
import { createQueryClient } from "@/lib/query-client";

describe("createQueryClient", () => {
  it("retorna instância de QueryClient", () => {
    const qc = createQueryClient();
    expect(qc).toBeDefined();
    expect(typeof qc.getQueryCache).toBe("function");
    expect(typeof qc.getMutationCache).toBe("function");
  });

  it("aplica defaults corretos para queries", () => {
    const qc = createQueryClient();
    const defaults = qc.getDefaultOptions().queries;
    expect(defaults?.retry).toBe(1);
    expect(defaults?.staleTime).toBe(30_000);
    expect(defaults?.refetchOnWindowFocus).toBe(false);
  });

  it("aplica defaults corretos para mutations", () => {
    const qc = createQueryClient();
    const defaults = qc.getDefaultOptions().mutations;
    expect(defaults?.retry).toBe(0);
  });

  it("queryCache e mutationCache estão configurados", () => {
    const qc = createQueryClient();
    expect(qc.getQueryCache()).toBeDefined();
    expect(qc.getMutationCache()).toBeDefined();
  });
});
