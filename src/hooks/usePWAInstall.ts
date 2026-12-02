import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type DevicePlatformHint = 'android' | 'ios' | 'desktop';

let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
let globalInstalled = false;
const promptListeners = new Set<() => void>();

function notifyListeners() {
  promptListeners.forEach((cb) => cb());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    globalInstalled = true;
    globalDeferredPrompt = null;
    notifyListeners();
  });
}

export function getPublicInstallUrl(): string {
  if (typeof window === 'undefined') {
    return 'https://borina-finance.app';
  }
  const { protocol, host } = window.location;
  if (host.startsWith('ais-dev-')) {
    return `${protocol}//${host.replace(/^ais-dev-/, 'ais-pre-')}`;
  }
  return window.location.origin;
}

function detectEnvironment() {
  if (typeof window === 'undefined') {
    return {
      isStandalone: false,
      isEmbeddedIframe: false,
      isIOS: false,
      isIOSSafari: false,
      isAndroid: false,
      isSamsungBrowser: false,
      isMac: false,
      isInAppBrowser: false,
      platformHint: 'desktop' as DevicePlatformHint,
      installUrl: 'https://borina-finance.app',
    };
  }

  let isEmbeddedIframe = false;
  try {
    isEmbeddedIframe = window.self !== window.top;
  } catch {
    isEmbeddedIframe = true;
  }

  const isStandalone =
    globalInstalled ||
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  const ua = window.navigator.userAgent.toLowerCase();
  const isIOS =
    /iphone|ipad|ipod/.test(ua) || (ua.includes('mac') && 'ontouchend' in document);
  const isAndroid = /android/.test(ua);
  const isMac = /macintosh|mac os x/.test(ua) && !isIOS;
  const isSamsungBrowser = /samsungbrowser/.test(ua);
  const isInAppBrowser =
    /fbav|fban|fb_iab|messenger|instagram|telegram|tgweb|line\/|tiktok|musical_ly|zalo|micromessenger|snapchat|; wv\)/.test(
      ua
    );
  const isIOSSafari =
    isIOS &&
    /safari/.test(ua) &&
    !/crios|fxios|edgios|opios|duckduckgo/.test(ua) &&
    !isInAppBrowser;

  const platformHint: DevicePlatformHint = isIOS
    ? 'ios'
    : isAndroid
      ? 'android'
      : 'desktop';

  return {
    isStandalone,
    isEmbeddedIframe,
    isIOS,
    isIOSSafari,
    isAndroid,
    isSamsungBrowser,
    isMac,
    isInAppBrowser,
    platformHint,
    installUrl: getPublicInstallUrl(),
  };
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => globalDeferredPrompt
  );
  const [env, setEnv] = useState(() => detectEnvironment());

  useEffect(() => {
    const sync = () => {
      setDeferredPrompt(globalDeferredPrompt);
      setEnv(detectEnvironment());
    };

    sync();
    promptListeners.add(sync);

    const media = window.matchMedia('(display-mode: standalone)');
    const onMediaChange = () => sync();
    media.addEventListener('change', onMediaChange);

    return () => {
      promptListeners.delete(sync);
      media.removeEventListener('change', onMediaChange);
    };
  }, []);

  const install = async () => {
    const promptEvent = deferredPrompt || globalDeferredPrompt;
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      globalInstalled = true;
      globalDeferredPrompt = null;
      notifyListeners();
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled: env.isStandalone,
    isEmbeddedIframe: env.isEmbeddedIframe,
    isIOS: env.isIOS,
    isIOSSafari: env.isIOSSafari,
    isAndroid: env.isAndroid,
    isSamsungBrowser: env.isSamsungBrowser,
    isMac: env.isMac,
    isInAppBrowser: env.isInAppBrowser,
    platformHint: env.platformHint,
    installUrl: env.installUrl,
    install,
  };
}
