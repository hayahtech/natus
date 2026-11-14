import { test, expect } from "@playwright/test";

test.describe("Transações — fluxo de criação", () => {
  test("rota /movimentacoes carrega e mostra CTA 'Nova Movimentação'", async ({ page }) => {
    await page.goto("/movimentacoes");
    await expect(page.getByRole("button", { name: /Nova Movimenta/i }).first()).toBeVisible({
      timeout: 15_000,
    });
  });

  test("CTA abre o dialog 'Nova Movimentação'", async ({ page }) => {
    await page.goto("/movimentacoes");
    await page.getByRole("button", { name: /Nova Movimenta/i }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("dialog").getByText(/Nova Movimenta/i).first()).toBeVisible();
  });

  test("dialog tem os campos obrigatórios (descrição, valor, data)", async ({ page }) => {
    await page.goto("/movimentacoes");
    await page.getByRole("button", { name: /Nova Movimenta/i }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Campos mínimos esperados num form de transação
    await expect(page.getByLabel(/descri/i)).toBeVisible();
    await expect(page.getByLabel(/valor/i)).toBeVisible();
    await expect(page.getByLabel(/data/i)).toBeVisible();
  });

  test("botão Cancelar fecha o dialog sem persistir", async ({ page }) => {
    await page.goto("/movimentacoes");
    await page.getByRole("button", { name: /Nova Movimenta/i }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();

    await page.getByRole("button", { name: /^cancelar$/i }).click();
    await expect(page.getByRole("dialog")).toBeHidden({ timeout: 5_000 });
  });
});
