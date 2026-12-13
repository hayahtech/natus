import { describe, it, expect } from "vitest";
import vercel from "../../vercel.json";

// Guarda dos cabeçalhos de produção (vercel.json). O Vite local não aplica nada disto,
// então só este teste percebe se alguém afrouxar a política.
const geral = vercel.headers.find((h) => h.source === "/(.*)");
const cabecalho = (nome: string) => geral?.headers.find((h) => h.key === nome)?.value ?? "";
const diretiva = (nome: string) =>
  cabecalho("Content-Security-Policy")
    .split(";")
    .map((d) => d.trim())
    .find((d) => d.startsWith(`${nome} `)) ?? "";

describe("cabeçalhos de segurança", () => {
  it("connect-src só fala com um Supabase, sem curinga", () => {
    // Com *.supabase.co, um script injetado mandaria os dados para um projeto do atacante.
    // Se o banco mudar de projeto, o host daqui muda junto com VITE_SUPABASE_URL.
    const connect = diretiva("connect-src");
    expect(connect).not.toContain("*");
    const hosts = connect.match(/https:\/\/[a-z0-9]+\.supabase\.co/g) ?? [];
    expect(hosts).toHaveLength(1);
    expect(connect).toContain(String(hosts[0]).replace("https://", "wss://"));
  });

  it("script só do próprio site, sem plugin e sem moldura", () => {
    expect(diretiva("script-src")).toBe("script-src 'self'");
    expect(diretiva("object-src")).toBe("object-src 'none'");
    expect(diretiva("frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(cabecalho("X-Frame-Options")).toBe("DENY");
  });

  it("isolamento e transporte", () => {
    expect(cabecalho("Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(cabecalho("Strict-Transport-Security")).toContain("max-age=63072000");
    expect(cabecalho("X-Content-Type-Options")).toBe("nosniff");
    // O filtro antigo dos navegadores abria vazamento; o recomendado é desligar
    expect(cabecalho("X-XSS-Protection")).toBe("0");
  });
});
