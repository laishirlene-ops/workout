import type { Page } from "@playwright/test";

/** Collects console errors and 5xx responses. Call errors() in afterEach and expect it to be empty. */
export function watch(page: Page) {
  const found: string[] = [];
  page.on("console", (m) => {
    // MediaPipe prints harmless "INFO: ..." lines through console.error
    if (m.type() === "error" && !m.text().startsWith("INFO:")) found.push(`console: ${m.text()}`);
  });
  page.on("pageerror", (e) => found.push(`page error: ${e.message}`));
  page.on("response", (r) => { if (r.status() >= 500) found.push(`${r.status()} ${r.url()}`); });
  return () => found;
}
