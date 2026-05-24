import { renderHook, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("@/lib/audit-log", () => ({
  buscarAuditLog: vi.fn(),
}));

import { buscarAuditLog } from "@/lib/audit-log";
import { useAuditLog } from "@/hooks/useAuditLog";

const mockBuscar = buscarAuditLog as ReturnType<typeof vi.fn>;

describe("useAuditLog", () => {
  beforeEach(() => vi.clearAllMocks());

  it("inicia com loading true e entries vazio", async () => {
    mockBuscar.mockResolvedValue({ data: [], error: null });
    const { result } = renderHook(() => useAuditLog());
    expect(result.current.loading).toBe(true);
    expect(result.current.entries).toEqual([]);
    await waitFor(() => expect(result.current.loading).toBe(false));
  });

  it("carrega entries ao montar", async () => {
    const mockEntries = [
      {
        id: 1,
        user_id: "u1",
        tabela: "public.natus_transacoes",
        operacao: "INSERT",
        registro_id: null,
        dados_antes: null,
        dados_depois: { valor: 100 },
        criado_em: new Date().toISOString(),
      },
    ];
    mockBuscar.mockResolvedValue({ data: mockEntries, error: null });
    const { result } = renderHook(() => useAuditLog());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.entries).toHaveLength(1);
    expect(result.current.error).toBeNull();
  });

  it("expõe error quando busca falha", async () => {
    mockBuscar.mockResolvedValue({ data: [], error: "Permissão negada" });
    const { result } = renderHook(() => useAuditLog());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("Permissão negada");
    expect(result.current.entries).toEqual([]);
  });

  it("refetch incrementa tick e recarrega", async () => {
    mockBuscar.mockResolvedValue({ data: [], error: null });
    const { result } = renderHook(() => useAuditLog());
    await waitFor(() => expect(result.current.loading).toBe(false));

    const callsBefore = mockBuscar.mock.calls.length;
    result.current.refetch();
    await waitFor(() => expect(mockBuscar.mock.calls.length).toBeGreaterThan(callsBefore));
  });
});
