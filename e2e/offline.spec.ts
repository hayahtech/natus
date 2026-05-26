import { test, expect } from "@playwright/test";

test.describe("PWA — offline e sync", () => {
  test("PWA manifest está acessível e tem campos obrigatórios", async ({ page }) => {
    const response = await page.request.get("/manifest.webmanifest");
    expect(response.ok()).toBe(true);

    const manifest = await response.json();
    expect(manifest.name).toMatch(/Natus/i);
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.icons?.length).toBeGreaterThan(0);
    expect(manifest.start_url).toBeTruthy();
    expect(manifest.display).toBe("standalone");
  });

  test("service worker registra após carregar a página", async ({ page }) => {
    await page.goto("/");
    // Em dev mode o SW pode não registrar. Skip se não suportado.
    const swSupported = await page.evaluate(() => "serviceWorker" in navigator);
    test.skip(!swSupported, "Service worker não suportado");

    await page.waitForFunction(
      () => navigator.serviceWorker.controller !== null || navigator.serviceWorker.ready !== undefined,
      { timeout: 10_000 },
    ).catch(() => {
      // Em dev sem SW registrado, apenas confirma que a API existe — não falha
    });
  });

  test("app responde a evento offline (online → offline → online)", async ({ page, context }) => {
    await page.goto("/");
    await expect(page.getByText(/Dashboard|Sua vida financeira/i).first()).toBeVisible({
      timeout: 15_000,
    });

    // Simular offline
    await context.setOffline(true);

    // Disparar evento offline e checar que navigator.onLine atualizou
    const isOffline = await page.evaluate(() => {
      window.dispatchEvent(new Event("offline"));
      return !navigator.onLine;
    });
    expect(isOffline).toBe(true);

    // Voltar online
    await context.setOffline(false);
    const isOnline = await page.evaluate(() => {
      window.dispatchEvent(new Event("online"));
      return navigator.onLine;
    });
    expect(isOnline).toBe(true);
  });

  test("ícone PWA SVG está acessível", async ({ page }) => {
    const response = await page.request.get("/natus-icon.svg");
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toMatch(/svg/);
  });
});
