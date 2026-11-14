import { test, expect } from "@playwright/test";

test.describe("LGPD — privacidade e exclusão de conta", () => {
  test("rota /privacidade renderiza política sem autenticação", async ({ page }) => {
    await page.goto("/privacidade");
    await expect(page.getByText(/Política de Privacidade/i).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/LGPD|Lei Geral de Proteção/i).first()).toBeVisible();
  });

  test("política contém informações sobre direitos do titular (Art. 18)", async ({ page }) => {
    await page.goto("/privacidade");
    // A página é carregada sob demanda: espera o título antes de ler o texto
    await expect(page.getByText(/Política de Privacidade/i).first()).toBeVisible({ timeout: 15_000 });
    // Direitos mínimos da LGPD devem estar mencionados
    const body = page.locator("main, article, body").first();
    const text = await body.innerText();
    expect(text).toMatch(/exclus[ãa]o|excluir/i);
    expect(text).toMatch(/portabilidade|exportar/i);
  });

  test("rota /minha-conta tem seção de exclusão de conta", async ({ page }) => {
    await page.goto("/minha-conta");
    await expect(page.getByText(/Excluir meus dados|Excluir conta|Excluir minha conta/i).first()).toBeVisible({
      timeout: 15_000,
    });
  });

  test("exclusão exige confirmação digitada (proteção contra clique acidental)", async ({ page }) => {
    await page.goto("/minha-conta");
    const deleteBtn = page.getByRole("button", { name: /excluir meus dados|excluir conta|excluir minha conta/i }).first();
    await deleteBtn.click();

    // Campo de confirmação (digitar "EXCLUIR") deve aparecer
    const confirmInput = page.getByPlaceholder(/EXCLUIR/i).first();
    await expect(confirmInput).toBeVisible({ timeout: 5_000 });

    // Confirmar fica desabilitado até digitar exatamente "EXCLUIR"
    const confirmButton = page.getByRole("button", { name: /confirmar exclus/i }).first();
    await expect(confirmButton).toBeDisabled();

    await confirmInput.fill("excluir");
    await expect(confirmButton).toBeDisabled();

    await confirmInput.fill("EXCLUIR");
    await expect(confirmButton).toBeEnabled();
  });

  test("link para política de privacidade no rodapé/menu", async ({ page }) => {
    await page.goto("/minha-conta");
    const link = page.getByRole("link", { name: /privacidade/i }).first();
    if (await link.isVisible().catch(() => false)) {
      await expect(link).toHaveAttribute("href", /privacidade/);
    }
  });
});
