// Die Tests öffnen die App so, wie GitHub Pages sie ausliefert, in einem Browser in Handygröße.
// APP_ORDNER prüft einen anderen Stand der App, zum Beispiel eine ältere Version.
const path = require('path');
const { defineConfig } = require('@playwright/test');
const PORT = +(process.env.PORT || 4173);

module.exports = defineConfig({
  testDir: __dirname,
  timeout: 60000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    browserName: 'chromium',
    viewport: { width: 412, height: 915 },
    isMobile: true,
    hasTouch: true,
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
    screenshot: 'only-on-failure',
    // Sonst gingen Abrufe an den nachgestellten Diensten vorbei. offline.spec.js erlaubt ihn ausdrücklich.
    serviceWorkers: 'block',
  },
  webServer: {
    command: `python3 -m http.server ${PORT}`,
    cwd: path.resolve(process.env.APP_ORDNER || path.join(__dirname, '..')),
    url: `http://localhost:${PORT}/index.html`,
    reuseExistingServer: false,
    stdout: 'ignore',
    stderr: 'ignore',
  },
});
