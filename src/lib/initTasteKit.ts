declare global {
  interface Window {
    __tasteKitLoaded?: boolean;
  }
}

function appendModuleScript(src: string): Promise<void> {
  return new Promise((resolve) => {
    const existing = document.querySelector(`script[data-taste-src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.type = 'module';
    script.src = src;
    script.dataset.tasteSrc = src;
    script.onload = () => resolve();
    script.onerror = () => resolve();
    document.body.appendChild(script);
  });
}

export function initTasteKit(): void {
  if (typeof window === 'undefined' || window.__tasteKitLoaded) {
    return;
  }
  window.__tasteKitLoaded = true;

  void (async () => {
    await appendModuleScript('assets/system.js');
    await appendModuleScript('assets/motion/motion.js');
    await appendModuleScript('assets/layout/layout.js');
  })();
}
