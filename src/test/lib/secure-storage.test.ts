import { describe, it, expect, beforeEach } from "vitest";
import {
  secureSetItem,
  secureGetItem,
  secureRemoveItem,
  secureWipeAll,
  __resetKeyCacheForTests,
} from "@/lib/secure-storage";

describe("secure-storage", () => {
  beforeEach(async () => {
    localStorage.clear();
    await secureWipeAll();
    __resetKeyCacheForTests();
  });

  it("salva e recupera um valor", async () => {
    await secureSetItem("test-key", "valor secreto");
    const result = await secureGetItem("test-key");
    expect(result).toBe("valor secreto");
  });

  it("retorna null para chave inexistente", async () => {
    const result = await secureGetItem("nao-existe");
    expect(result).toBeNull();
  });

  it("remove um item", async () => {
    await secureSetItem("temp", "dados");
    secureRemoveItem("temp");
    const result = await secureGetItem("temp");
    expect(result).toBeNull();
  });

  it("salva dados criptografados (nao e plaintext no localStorage)", async () => {
    const valor = "dados financeiros sensiveis CPF 123.456.789-00";
    await secureSetItem("sensitive", valor);

    const raw = localStorage.getItem("sec_sensitive");
    expect(raw).not.toBeNull();
    expect(raw).not.toBe(valor);

    const parsed = JSON.parse(raw!);
    expect(parsed).toHaveProperty("iv");
    expect(parsed).toHaveProperty("data");
    expect(parsed.v).toBe(2);

    const recovered = await secureGetItem("sensitive");
    expect(recovered).toBe(valor);
  });

  it("funciona com strings JSON complexas", async () => {
    const obj = { transacoes: [{ id: "1", valor: 1500.5 }], total: 1 };
    const json = JSON.stringify(obj);
    await secureSetItem("json-data", json);

    const recovered = await secureGetItem("json-data");
    expect(JSON.parse(recovered!)).toEqual(obj);
  });

  it("nao expoe a chave AES no localStorage (legacy natus_sk removida)", async () => {
    // Simula resíduo da implementação anterior
    localStorage.setItem("natus_sk", "chave-antiga-base64-extractable");

    await secureSetItem("x", "y");

    // A primeira gravação deve ter limpado a chave legada
    expect(localStorage.getItem("natus_sk")).toBeNull();

    // Nenhuma outra entrada deve conter material de chave em claro
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)!;
      expect(key).not.toBe("natus_sk");
    }
  });

  it("secureWipeAll remove todos os sec_* e a master key", async () => {
    await secureSetItem("a", "alpha");
    await secureSetItem("b", "beta");

    expect(localStorage.getItem("sec_a")).not.toBeNull();
    expect(localStorage.getItem("sec_b")).not.toBeNull();

    await secureWipeAll();

    expect(localStorage.getItem("sec_a")).toBeNull();
    expect(localStorage.getItem("sec_b")).toBeNull();

    // Após wipe, uma nova chave é gerada — valores antigos não são recuperáveis
    await secureSetItem("c", "gamma");
    expect(await secureGetItem("c")).toBe("gamma");
  });

  it("gera IVs diferentes a cada gravacao (nao reusa nonce)", async () => {
    await secureSetItem("k1", "mesmo-valor");
    const raw1 = JSON.parse(localStorage.getItem("sec_k1")!);

    await secureSetItem("k2", "mesmo-valor");
    const raw2 = JSON.parse(localStorage.getItem("sec_k2")!);

    expect(raw1.iv).not.toBe(raw2.iv);
    expect(raw1.data).not.toBe(raw2.data);
  });
});
