// Installs the service worker that keeps the app available offline. A new version waits until this
// page has loaded every file of its own, then takes over for the next launch. On localhost the
// stored copy would hide edits, so development runs without it.
export function registerOffline() {
  if (!('serviceWorker' in navigator) || window.location.hostname === 'localhost') return;
  const takeOver = (registration) => registration.waiting?.postMessage('take-over');
  window.addEventListener('load', async () => {
    const registration = await navigator.serviceWorker.register('./sw.js');
    takeOver(registration);
    registration.addEventListener('updatefound', () => {
      registration.installing.addEventListener('statechange', () => takeOver(registration));
    });
  });
}
