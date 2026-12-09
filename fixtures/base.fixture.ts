/**
 * Punto de extensión común para las suites de Playwright.
 * Conserva las fixtures nativas y su ciclo de vida por prueba.
 * No crea páginas, clientes ni recursos adicionales.
 */
export { test, expect } from '@playwright/test';
