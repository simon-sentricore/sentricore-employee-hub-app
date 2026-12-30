export const HUB_ORIGIN = 'https://people.sentricore.uk.com';
export const HUB_HOST = 'people.sentricore.uk.com';
export const ENTRA_TENANT_ID = 'c8f451eb-e5ef-4e5f-a215-6484153899f4';

/**
 * Paths confirmed on the live Hub on 30 December 2026.
 * /my-documents, /rota and /policies currently return 404, so the tabs
 * follow the Hub's own navigation instead of guessed employee routes.
 */
export const HUB_TABS = [
  { key: 'home', label: 'Home', path: '/', icon: 'home' },
  { key: 'new', label: 'New starter', path: '/new', icon: 'person-add' },
  { key: 'templates', label: 'Templates', path: '/templates', icon: 'document-text' },
  { key: 'audit', label: 'Audit', path: '/audit', icon: 'shield-checkmark' },
] as const;

export type HubTabKey = (typeof HUB_TABS)[number]['key'];

export const AUTH_PATHS = [
  '/login',
  '/mfa',
  '/register',
  '/forgot-password',
  '/reset-password',
] as const;

const IN_APP_HOSTS = [
  HUB_HOST,
  'login.microsoftonline.com',
  'login.microsoft.com',
  'login.live.com',
  'login.windows.net',
  'account.live.com',
  'account.microsoft.com',
  'device.login.microsoftonline.com',
  'aadcdn.msauth.net',
  'aadcdn.msftauth.net',
  'aadcdn.msftauthimages.net',
  'aadcdn.msauthimages.net',
];

const IN_APP_HOST_SUFFIXES = [
  '.microsoftonline.com',
  '.microsoft.com',
  '.msauth.net',
  '.msftauth.net',
  '.msidentity.com',
  '.microsoftonline-p.com',
  '.microsoftazuread-sso.com',
  '.live.com',
  '.msauthimages.net',
  '.msftauthimages.net',
  '.base44.com',
  '.base44.app',
];

export function hubUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `${HUB_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

export function pathFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.pathname || '/';
  } catch {
    return '/';
  }
}

export function tabForPath(pathname: string): HubTabKey | null {
  if (pathname === '/' || pathname === '') {
    return 'home';
  }
  if (pathname.startsWith('/new') || pathname.startsWith('/starters')) {
    return 'new';
  }
  if (pathname.startsWith('/templates')) {
    return 'templates';
  }
  if (pathname.startsWith('/audit')) {
    return 'audit';
  }
  return null;
}

export function isAuthPath(pathname: string): boolean {
  return AUTH_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function hostnameOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function shouldOpenInApp(url: string): boolean {
  if (
    url.startsWith('about:') ||
    url.startsWith('blob:') ||
    url.startsWith('data:') ||
    url.startsWith('file:')
  ) {
    return true;
  }

  const host = hostnameOf(url);
  if (!host) {
    return false;
  }
  if (IN_APP_HOSTS.includes(host)) {
    return true;
  }
  return IN_APP_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

export function isExternalScheme(url: string): boolean {
  return /^(mailto:|tel:|sms:|geo:|maps:)/i.test(url);
}

export function looksLikeDownload(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.startsWith('blob:') ||
    lower.includes('.pdf') ||
    lower.includes('download=') ||
    lower.includes('/download') ||
    lower.includes('content-disposition')
  );
}

/** Chrome-like UA so Microsoft Entra does not treat Android WebView as an embedded browser. */
export const ANDROID_CHROME_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.135 Mobile Safari/537.36';
