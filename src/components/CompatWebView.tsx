import { createElement, type Ref } from 'react';
import { WebView, type WebViewProps } from 'react-native-webview';

export type HubWebViewHandle = {
  goBack: () => void;
  reload: () => void;
  injectJavaScript: (script: string) => void;
};

type Props = WebViewProps & {
  ref?: Ref<HubWebViewHandle>;
};

/**
 * react-native-webview 14 still types WebView as a class component, which
 * React 19's JSX checker rejects. createElement keeps the same runtime view.
 */
export function CompatWebView({ ref, ...props }: Props) {
  return createElement(WebView as never, { ...props, ref });
}
