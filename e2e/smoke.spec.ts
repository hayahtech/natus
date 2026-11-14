import { test, expect } from "@playwright/test";

test.describe("Natus — smoke", () => {
  test("home renderiza dashboard sem erros de console", async ({ page }) => {
    const erros: string[] = [];
    page.on("pageerror", (err) => erros.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") erros.push(msg.text());
    });

    await page.goto("/");
    await expect(page).toHaveTitle(/Natus/i);
    await expect(page.getByText(/Dashboard|Sua vida financeira/i).first()).toBeVisible({ timeout: 15_000 });
    expect(erros, `Console errors:\n${erros.join("\n")}`).toEqual([]);
  });

  test("sidebar mostra as 3 entradas novas (Recorrentes, Auto-categorização, IRPF)", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: /Recorrentes/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Auto-categoriza/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /IRPF/i })).toBeVisible();
  });

  test("rota /recorrentes mostra empty state", async ({ page }) => {
    await page.goto("/recorrentes");
    await expect(page.getByText(/Nenhuma regra recorrente/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: /Criar primeira regra/i })).toBeVisible();
  });

  test("rota /regras-categoria mostra empty state", async ({ page }) => {
    await page.goto("/regras-categoria");
    await expect(page.getByText(/Sem regras de categoriza/i)).toBeVisible({ timeout: 15_000 });
  });

  test("rota /relatorios/irpf mostra hero com ano-base", async ({ page }) => {
    await page.goto("/relatorios/irpf");
    await expect(page.getByText(/Relat[óo]rio IRPF/i).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Ano-base/i).first()).toBeVisible();
    await expect(page.getByText(/Base de c[áa]lculo/i).first()).toBeVisible();
  });

  test("nova regra recorrente abre o dialog", async ({ page }) => {
    await page.goto("/recorrentes");
    await page.getByRole("button", { name: /Criar primeira regra/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByText(/Nova regra recorrente/i)).toBeVisible();
  });
});
