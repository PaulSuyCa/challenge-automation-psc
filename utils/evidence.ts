import type { APIResponse, Page, TestInfo } from '@playwright/test';

export function sanitizeEvidenceName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'evidence';
}

/**
 * Genera una captura full page y la adjunta al reporte HTML de Playwright.
 */
export async function takeScreenshot(
  page: Page,
  testInfo: TestInfo,
  screenshotName: string
): Promise<void> {
  const sanitizedName = sanitizeEvidenceName(screenshotName);
  const screenshotPath = testInfo.outputPath(`${sanitizedName}.png`);

  await page.screenshot({
    path: screenshotPath,
    fullPage: true,
  });

  await testInfo.attach(`${sanitizedName}.png`, {
    path: screenshotPath,
    contentType: 'image/png',
  });
}

/** Adjunta únicamente metadatos HTTP, nunca secretos, cabeceras ni cuerpos. */
export async function attachHttpSummary(testInfo: TestInfo, method: string, { response, durationMs }: { response: APIResponse; durationMs: number }): Promise<void> {
  await testInfo.attach('http-summary', {
    body: JSON.stringify({ method, status: response.status(), durationMs: Math.round(durationMs) }),
    contentType: 'application/json',
  });
}
