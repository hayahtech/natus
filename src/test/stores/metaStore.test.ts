import { beforeEach, describe, expect, it } from "vitest";
import { useMetaStore, type MetaFinanceira, type AporteMeta } from "@/stores/metaStore";

const makeMeta = (over: Partial<MetaFinanceira> = {}): MetaFinanceira => ({
  id: "m1",
  nome: "Viagem",
  emoji: "✈️",
  categoria: "Lazer",
  valorAlvo: 10000,
  valorAtual: 0,
  dataAlvo: "2030-12-31",
  prioridade: "alta",
  cor: "#000",
  instrumento: "Tesouro",
  aportes: [],
  status: "em_andamento",
  aporteMensal: 500,
  ...over,
});

const makeAporte = (over: Partial<AporteMeta> = {}): AporteMeta => ({
  id: "a1",
  data: "2026-05-23",
  valor: 1000,
  instrumento: "Tesouro",
  ...over,
});

describe("metaStore", () => {
  beforeEach(() => {
    useMetaStore.setState({ metas: [] });
  });

  it("addMeta acrescenta", () => {
    useMetaStore.getState().addMeta(makeMeta());
    expect(useMetaStore.getState().metas).toHaveLength(1);
  });

  it("addAporte soma ao valorAtual e arquiva no array de aportes", () => {
    useMetaStore.getState().addMeta(makeMeta({ id: "m1", valorAtual: 500 }));
    useMetaStore.getState().addAporte("m1", makeAporte({ valor: 250 }));
    const meta = useMetaStore.getState().metas[0];
    expect(meta.valorAtual).toBe(750);
    expect(meta.aportes).toHaveLength(1);
  });

  it("addAporte muda status para concluida quando atinge alvo", () => {
    useMetaStore.getState().addMeta(makeMeta({ id: "m1", valorAtual: 9500, valorAlvo: 10000 }));
    useMetaStore.getState().addAporte("m1", makeAporte({ valor: 500 }));
    expect(useMetaStore.getState().metas[0].status).toBe("concluida");
  });

  it("addAporte mantém status quando ainda não atingiu alvo", () => {
    useMetaStore.getState().addMeta(makeMeta({ id: "m1", valorAtual: 1000, valorAlvo: 10000 }));
    useMetaStore.getState().addAporte("m1", makeAporte({ valor: 100 }));
    expect(useMetaStore.getState().metas[0].status).toBe("em_andamento");
  });

  it("updateMeta atualiza campos parciais", () => {
    useMetaStore.getState().addMeta(makeMeta({ id: "m1", nome: "Antigo" }));
    useMetaStore.getState().updateMeta("m1", { nome: "Novo" });
    expect(useMetaStore.getState().metas[0].nome).toBe("Novo");
  });

  it("removeMeta tira do array", () => {
    useMetaStore.getState().addMeta(makeMeta({ id: "m1" }));
    useMetaStore.getState().addMeta(makeMeta({ id: "m2" }));
    useMetaStore.getState().removeMeta("m1");
    expect(useMetaStore.getState().metas).toHaveLength(1);
    expect(useMetaStore.getState().metas[0].id).toBe("m2");
  });

  it("progressoTotal calcula média ponderada", () => {
    useMetaStore.getState().setMetas([
      makeMeta({ id: "a", valorAlvo: 1000, valorAtual: 500 }),
      makeMeta({ id: "b", valorAlvo: 1000, valorAtual: 250 }),
    ]);
    expect(useMetaStore.getState().progressoTotal()).toBe(38);
  });

  it("progressoTotal retorna 0 com lista vazia", () => {
    expect(useMetaStore.getState().progressoTotal()).toBe(0);
  });

  it("metasPorStatus agrupa por status", () => {
    useMetaStore.getState().setMetas([
      makeMeta({ id: "a", status: "em_andamento" }),
      makeMeta({ id: "b", status: "concluida" }),
      makeMeta({ id: "c", status: "em_andamento" }),
    ]);
    const por = useMetaStore.getState().metasPorStatus();
    expect(por.em_andamento).toHaveLength(2);
    expect(por.concluida).toHaveLength(1);
    expect(por.pausada).toHaveLength(0);
  });

  it("metasAtrasadas detecta dataAlvo anterior a hoje", () => {
    useMetaStore.getState().setMetas([
      makeMeta({ id: "a", dataAlvo: "2020-01-01", status: "em_andamento" }),
      makeMeta({ id: "b", dataAlvo: "2099-01-01", status: "em_andamento" }),
      makeMeta({ id: "c", dataAlvo: "2020-01-01", status: "concluida" }),
    ]);
    const atrasadas = useMetaStore.getState().metasAtrasadas();
    expect(atrasadas).toHaveLength(1);
    expect(atrasadas[0].id).toBe("a");
  });
});
