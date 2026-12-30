import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { WebViewNavigation } from 'react-native-webview';
import type {
  FileDownloadEvent,
  ShouldStartLoadRequest,
  WebViewErrorEvent,
  WebViewHttpErrorEvent,
  WebViewMessageEvent,
  WebViewOpenWindowEvent,
} from 'react-native-webview/lib/WebViewTypes';

import { CompatWebView, type HubWebViewHandle } from '@/components/CompatWebView';
import { HubTabBar } from '@/components/HubTabBar';
import { StatusScreen } from '@/components/StatusScreen';
import { useOnline } from '@/hooks/useOnline';
import { DOWNLOAD_BRIDGE_JS, downloadUrlAndShare, saveBase64AndShare } from '@/lib/downloads';
import {
  ANDROID_CHROME_UA,
  HUB_ORIGIN,
  HUB_TABS,
  hubUrl,
  isAuthPath,
  isExternalScheme,
  looksLikeDownload,
  pathFromUrl,
  shouldOpenInApp,
  tabForPath,
  type HubTabKey,
} from '@/lib/hub';
import { colours, fonts } from '@/lib/theme';

type LoadState = 'loading' | 'ready' | 'error';

export function HubApp() {
  const insets = useSafeAreaInsets();
  const webRef = useRef<HubWebViewHandle>(null);
  const { online, checked } = useOnline();
  const [sourcePath, setSourcePath] = useState('/');
  const [currentUrl, setCurrentUrl] = useState(hubUrl('/'));
  const [canGoBack, setCanGoBack] = useState(false);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [errorMessage, setErrorMessage] = useState('The Employee Hub could not be loaded.');
  const [downloadBusy, setDownloadBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const activeTab = useMemo(() => tabForPath(pathFromUrl(currentUrl)), [currentUrl]);
  const showTabs = !isAuthPath(pathFromUrl(currentUrl));

  const navigateTo = useCallback(
    (nextPath: string) => {
      setLoadState('loading');
      setCurrentUrl(hubUrl(nextPath));
      if (nextPath === sourcePath) {
        webRef.current?.reload();
        return;
      }
      setSourcePath(nextPath);
    },
    [sourcePath],
  );

  const reload = useCallback(() => {
    setLoadState('loading');
    setErrorMessage('The Employee Hub could not be loaded.');
    webRef.current?.reload();
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack) {
        webRef.current?.goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [canGoBack]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(timer);
  }, [notice]);

  const openExternal = useCallback(async (url: string) => {
    try {
      if (isExternalScheme(url)) {
        await Linking.openURL(url);
        return;
      }
      await WebBrowser.openBrowserAsync(url, {
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
        controlsColor: colours.cyan,
      });
    } catch {
      setNotice('That link could not be opened.');
    }
  }, []);

  const handleDownloadUrl = useCallback(async (url: string) => {
    setDownloadBusy(true);
    try {
      if (url.startsWith('blob:') || url.startsWith(HUB_ORIGIN)) {
        webRef.current?.injectJavaScript(
          `window.__sentriCoreDownload && window.__sentriCoreDownload(${JSON.stringify(url)}); true;`,
        );
        return;
      }
      await downloadUrlAndShare(url);
    } catch {
      setNotice('The document could not be downloaded.');
    } finally {
      setDownloadBusy(false);
    }
  }, []);

  const onShouldStart = useCallback(
    (request: ShouldStartLoadRequest) => {
      const { url } = request;
      if (!url) {
        return false;
      }
      if (isExternalScheme(url)) {
        void openExternal(url);
        return false;
      }
      if (looksLikeDownload(url) && !url.startsWith(HUB_ORIGIN + '/sign')) {
        void handleDownloadUrl(url);
        return false;
      }
      if (shouldOpenInApp(url)) {
        return true;
      }
      void openExternal(url);
      return false;
    },
    [handleDownloadUrl, openExternal],
  );

  const onNavigate = useCallback((nav: WebViewNavigation) => {
    setCanGoBack(nav.canGoBack);
    setCurrentUrl(nav.url);
  }, []);

  const onMessage = useCallback(async (event: WebViewMessageEvent) => {
    try {
      const payload = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        base64?: string;
        fileName?: string;
        mimeType?: string;
        message?: string;
      };
      if (payload.type === 'download' && payload.base64) {
        setDownloadBusy(true);
        await saveBase64AndShare({
          base64: payload.base64,
          fileName: payload.fileName,
          mimeType: payload.mimeType,
        });
      } else if (payload.type === 'download-error') {
        setNotice(payload.message || 'The document could not be downloaded.');
      }
    } catch {
      setNotice('The document could not be saved.');
    } finally {
      setDownloadBusy(false);
    }
  }, []);

  const onOpenWindow = useCallback(
    (event: WebViewOpenWindowEvent) => {
      const url = event.nativeEvent.targetUrl;
      if (!url) {
        return;
      }
      if (shouldOpenInApp(url)) {
        webRef.current?.injectJavaScript(
          `window.location.href = ${JSON.stringify(url)}; true;`,
        );
        return;
      }
      void openExternal(url);
    },
    [openExternal],
  );

  if (Platform.OS === 'web') {
    return <WebPreview />;
  }

  if (checked && !online) {
    return (
      <StatusScreen
        title="You are offline"
        body="Connect to the internet to open the SentriCore Employee Hub. Your sign-in stays on this device for when you are back online."
        actionLabel="Try again"
        onAction={reload}
      />
    );
  }

  if (loadState === 'error') {
    return (
      <StatusScreen
        title="Hub unavailable"
        body={errorMessage}
        actionLabel="Reload Hub"
        onAction={reload}
      />
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerRow}>
          {canGoBack ? (
            <Pressable
              onPress={() => webRef.current?.goBack()}
              style={styles.iconButton}
              accessibilityLabel="Go back">
              <Ionicons name="chevron-back" size={22} color={colours.white} />
            </Pressable>
          ) : (
            <View style={styles.iconButton} />
          )}
          <Image
            source={require('@/assets/images/logo-on-dark.png')}
            style={styles.headerLogo}
            contentFit="contain"
            accessibilityLabel="SentriCore"
          />
          <Pressable onPress={reload} style={styles.iconButton} accessibilityLabel="Refresh Hub">
            <Ionicons name="refresh" size={20} color={colours.cyan} />
          </Pressable>
        </View>
        <Text style={styles.headerKicker}>Employee Hub</Text>
      </View>

      <View style={styles.webWrap}>
        <HubWebView
          webRef={webRef}
          path={sourcePath}
          pullToRefresh
          onNavigate={onNavigate}
          onShouldStart={onShouldStart}
          onMessage={onMessage}
          onOpenWindow={onOpenWindow}
          onDownload={handleDownloadUrl}
          onLoadStart={() => setLoadState('loading')}
          onLoadEnd={() => {
            setLoadState('ready');
          }}
          onError={(event) => {
            setErrorMessage(event.nativeEvent.description || 'The Employee Hub could not be loaded.');
            setLoadState('error');
          }}
          onHttpError={(event) => {
            if (event.nativeEvent.statusCode >= 500) {
              setErrorMessage('The Employee Hub returned a server error. Please try again.');
              setLoadState('error');
            }
          }}
        />

        {loadState === 'loading' ? (
          <View style={styles.loading} pointerEvents="none">
            <ActivityIndicator size="large" color={colours.cyan} />
            <Text style={styles.loadingText}>Loading Employee Hub…</Text>
          </View>
        ) : null}

        {downloadBusy ? (
          <View style={styles.toast}>
            <ActivityIndicator color={colours.cyan} />
            <Text style={styles.toastText}>Preparing document…</Text>
          </View>
        ) : null}

        {notice ? (
          <View style={styles.toast}>
            <Text style={styles.toastText}>{notice}</Text>
          </View>
        ) : null}
      </View>

      {showTabs ? (
        <HubTabBar
          active={activeTab}
          onSelect={(key: HubTabKey) => {
            const tab = HUB_TABS.find((item) => item.key === key);
            if (tab) {
              navigateTo(tab.path);
            }
          }}
        />
      ) : (
        <View style={{ height: insets.bottom, backgroundColor: colours.navy }} />
      )}
    </View>
  );
}

type WebViewProps = {
  webRef: RefObject<HubWebViewHandle | null>;
  path: string;
  pullToRefresh?: boolean;
  onNavigate: (nav: WebViewNavigation) => void;
  onShouldStart: (request: ShouldStartLoadRequest) => boolean;
  onMessage: (event: WebViewMessageEvent) => void;
  onOpenWindow: (event: WebViewOpenWindowEvent) => void;
  onDownload: (url: string) => void;
  onLoadStart: () => void;
  onLoadEnd: () => void;
  onError: (event: WebViewErrorEvent) => void;
  onHttpError: (event: WebViewHttpErrorEvent) => void;
};

function HubWebView({
  webRef,
  path,
  pullToRefresh,
  onNavigate,
  onShouldStart,
  onMessage,
  onOpenWindow,
  onDownload,
  onLoadStart,
  onLoadEnd,
  onError,
  onHttpError,
}: WebViewProps) {
  return (
    <CompatWebView
      ref={webRef}
      source={{ uri: hubUrl(path) }}
      style={styles.flex}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled
      cacheEnabled
      sharedCookiesEnabled
      thirdPartyCookiesEnabled
      incognito={false}
      setSupportMultipleWindows
      allowsBackForwardNavigationGestures
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      pullToRefreshEnabled={Boolean(pullToRefresh)}
      userAgent={Platform.OS === 'android' ? ANDROID_CHROME_UA : undefined}
      applicationNameForUserAgent="SentriCoreHub"
      startInLoadingState={false}
      onNavigationStateChange={onNavigate}
      onShouldStartLoadWithRequest={onShouldStart}
      onMessage={onMessage}
      onOpenWindow={onOpenWindow}
      onFileDownload={(event: FileDownloadEvent) => onDownload(event.nativeEvent.downloadUrl)}
      injectedJavaScript={DOWNLOAD_BRIDGE_JS}
      onLoadStart={onLoadStart}
      onLoadEnd={onLoadEnd}
      onError={onError}
      onHttpError={onHttpError}
    />
  );
}

function WebPreview() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<HubTabKey>('home');
  const active = HUB_TABS.find((item) => item.key === tab) ?? HUB_TABS[0];

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerRow}>
          <View style={styles.iconButton} />
          <Image
            source={require('@/assets/images/logo-on-dark.png')}
            style={styles.headerLogo}
            contentFit="contain"
            accessibilityLabel="SentriCore"
          />
          <Pressable
            onPress={() => Linking.openURL(hubUrl(active.path))}
            style={styles.iconButton}
            accessibilityLabel="Open Hub">
            <Ionicons name="open-outline" size={20} color={colours.cyan} />
          </Pressable>
        </View>
        <Text style={styles.headerKicker}>Employee Hub</Text>
      </View>
      <View style={styles.webPreview}>
        <Text style={styles.previewTitle}>{active.label}</Text>
        <Text style={styles.previewBody}>
          The native app loads {hubUrl(active.path)} in a secure WebView. This browser preview cannot
          embed the live Hub because the site sends X-Frame-Options: DENY. Open the project in Expo
          Go on iPhone or Android to sign in with Microsoft Entra and use documents.
        </Text>
        <Pressable
          onPress={() => Linking.openURL(hubUrl(active.path))}
          style={styles.previewButton}
          accessibilityRole="link">
          <Text style={styles.previewButtonLabel}>Open {active.path === '/' ? 'Hub home' : active.path}</Text>
        </Pressable>
      </View>
      <HubTabBar active={tab} onSelect={setTab} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colours.navy,
  },
  flex: {
    flex: 1,
  },
  header: {
    backgroundColor: colours.navy,
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,216,238,0.35)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLogo: {
    width: 168,
    height: 42,
  },
  headerKicker: {
    marginTop: 4,
    textAlign: 'center',
    color: colours.cyan,
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 2.2,
    textTransform: 'uppercase',
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webWrap: {
    flex: 1,
    backgroundColor: colours.mist,
  },
  loading: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(3,5,30,0.72)',
    gap: 12,
  },
  loadingText: {
    color: colours.white,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    backgroundColor: colours.navyRaised,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toastText: {
    color: colours.white,
    fontFamily: fonts.regular,
    fontSize: 13,
    flex: 1,
  },
  webPreview: {
    flex: 1,
    backgroundColor: colours.navy,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  previewLogo: {
    width: 240,
    height: 74,
    marginBottom: 12,
  },
  previewTitle: {
    color: colours.white,
    fontFamily: fonts.bold,
    fontSize: 28,
    marginTop: 16,
    marginBottom: 10,
  },
  previewBody: {
    color: colours.slate,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 420,
  },
  previewButton: {
    marginTop: 22,
    backgroundColor: colours.violet,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  previewButtonLabel: {
    color: colours.white,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
  previewTabs: {
    marginTop: 28,
    width: '100%',
    maxWidth: 420,
    gap: 8,
  },
  previewTab: {
    backgroundColor: colours.navyRaised,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  previewTabLabel: {
    color: colours.white,
    fontFamily: fonts.semiBold,
  },
  previewTabPath: {
    color: colours.cyan,
    fontFamily: fonts.regular,
  },
});
