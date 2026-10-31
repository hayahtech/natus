import { test, expect } from "@playwright/test";

test.describe("Auth — fluxo de login", () => {
  test("tela de login renderiza com campos email/senha", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("textbox", { name: /e-?mail/i })).toBeVisible({ timeout: 15_000 });
    // a marca agora vem na arte (painel no desktop, faixa no celular)
    await expect(page.locator('img[alt^="Natus"]:visible').first()).toBeVisible();
  });

  test("erro: tentar entrar sem e-mail mostra mensagem", async ({ page }) => {
    await page.goto("/login");
    // Botão principal do form (Entrar / Criar conta)
    const submitButton = page.getByRole("button", { name: /entrar|criar conta|enviar link/i }).first();
    await submitButton.click();
    await expect(page.getByText(/insira seu e-?mail/i)).toBeVisible();
  });

  test("erro: tentar entrar com senha vazia mostra mensagem", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("textbox", { name: /e-?mail/i }).fill("teste@example.com");
    const submitButton = page.getByRole("button", { name: /^entrar$/i }).first();
    await submitButton.click();
    await expect(page.getByText(/insira sua senha/i)).toBeVisible();
  });

  test("login oferece só e-mail e senha (sem link por e-mail e sem cadastro)", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("textbox", { name: /e-?mail/i })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: /magic link|link por e-?mail/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /criar conta|cadastrar/i })).toHaveCount(0);
  });

  test("link para política de privacidade visível no login", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("link", { name: /política de privacidade/i })).toBeVisible({ timeout: 15_000 });
  });
});
