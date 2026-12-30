import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

function safeFileName(name: string | undefined, fallback: string): string {
  const cleaned = (name || fallback).replace(/[^\w.\- ()]/g, '_').slice(0, 80);
  return cleaned || fallback;
}

export async function shareLocalFile(uri: string, mimeType?: string, dialogTitle?: string) {
  if (Platform.OS === 'web') {
    return;
  }
  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error('Sharing is not available on this device.');
  }
  await Sharing.shareAsync(uri, {
    mimeType,
    dialogTitle: dialogTitle ?? 'Share document',
    UTI: mimeType === 'application/pdf' ? 'com.adobe.pdf' : undefined,
  });
}

export async function saveBase64AndShare(options: {
  base64: string;
  fileName?: string;
  mimeType?: string;
}) {
  const mimeType = options.mimeType || 'application/pdf';
  const extension = mimeType.includes('pdf') ? 'pdf' : 'bin';
  const fileName = safeFileName(options.fileName, `sentricore-document.${extension}`);
  const file = new File(Paths.cache, fileName);
  const binary = Uint8Array.from(atob(options.base64), (char) => char.charCodeAt(0));
  await file.write(binary);
  await shareLocalFile(file.uri, mimeType, 'Share or save document');
  return file.uri;
}

export async function downloadUrlAndShare(url: string, fileName?: string) {
  const guessed = safeFileName(fileName, url.split('/').pop() || 'sentricore-document.pdf');
  const destination = new File(Paths.cache, guessed);
  const output = await File.downloadFileAsync(url, destination);
  const mimeType = guessed.toLowerCase().endsWith('.pdf') ? 'application/pdf' : undefined;
  await shareLocalFile(output.uri, mimeType, 'Share or save document');
  return output.uri;
}

export const DOWNLOAD_BRIDGE_JS = `
(function () {
  if (window.__sentriCoreDownloadBridge) return true;
  window.__sentriCoreDownloadBridge = true;

  function post(payload) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify(payload));
    }
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onloadend = function () {
        var result = String(reader.result || '');
        var comma = result.indexOf(',');
        resolve(comma >= 0 ? result.slice(comma + 1) : result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  window.__sentriCoreDownload = function (url, fileName) {
    fetch(url, { credentials: 'include' })
      .then(function (response) {
        if (!response.ok) throw new Error('Download failed');
        var disposition = response.headers.get('content-disposition') || '';
        var match = /filename\\*?=(?:UTF-8''|")?([^\";]+)/i.exec(disposition);
        var resolvedName = fileName || (match && decodeURIComponent(match[1].replace(/"/g, ''))) || '';
        var mimeType = response.headers.get('content-type') || 'application/octet-stream';
        return response.blob().then(function (blob) {
          return blobToBase64(blob).then(function (base64) {
            post({ type: 'download', base64: base64, fileName: resolvedName, mimeType: mimeType });
          });
        });
      })
      .catch(function (error) {
        post({ type: 'download-error', message: String(error && error.message ? error.message : error) });
      });
  };

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target) return;
    var anchor = target.closest ? target.closest('a') : null;
    if (!anchor || !anchor.href) return;
    var href = anchor.href;
    var download = anchor.getAttribute('download');
    var isBlob = href.indexOf('blob:') === 0;
    var isPdf = /\\.pdf(\\?|$)/i.test(href) || /download/i.test(href);
    if (download || isBlob || isPdf) {
      event.preventDefault();
      window.__sentriCoreDownload(href, download || '');
    }
  }, true);

  true;
})();
true;
`;
