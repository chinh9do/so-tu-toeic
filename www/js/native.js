// Helpers for the Android APK build (Capacitor). On the web/PWA everything here is a no-op.
const capx = globalThis.capacitorExports;
export const isNative = !!(capx && capx.Capacitor && capx.Capacitor.isNativePlatform && capx.Capacitor.isNativePlatform());
const cache = {};
export function plugin(name) {
  if (!isNative) return null;
  if (!cache[name]) cache[name] = capx.registerPlugin(name);
  return cache[name];
}
export const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

export function blobToBase64(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] || '');
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });
}

// Prepare a file and return a function that must be called from a tap (user gesture)
// to share/save it. iOS only allows navigator.share right after a tap.
export async function prepareFile(blob, filename) {
  if (isNative) {
    const Filesystem = plugin('Filesystem');
    const Share = plugin('Share');
    const data = await blobToBase64(blob);
    const res = await Filesystem.writeFile({ path: filename, data, directory: 'CACHE' });
    return async () => { await Share.share({ title: filename, files: [res.uri] }); return 'shared'; };
  }
  const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
  const canShareFile = !!(navigator.canShare && navigator.canShare({ files: [file] }));
  return async () => {
    if (canShareFile && (isIOS || /Android/.test(navigator.userAgent))) {
      try { await navigator.share({ files: [file], title: filename }); return 'shared'; }
      catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    return 'downloaded';
  };
}

/* ---------- Daily reminder (APK only) ---------- */
export async function scheduleReminder(on, hhmm) {
  const LN = plugin('LocalNotifications');
  if (!LN) return { ok: false, reason: 'web' };
  try {
    await LN.cancel({ notifications: [{ id: 1001 }] }).catch(() => {});
    if (!on) return { ok: true };
    const perm = await LN.requestPermissions();
    if (perm.display !== 'granted') return { ok: false, reason: 'denied' };
    const [hour, minute] = String(hhmm || '20:30').split(':').map(Number);
    await LN.schedule({ notifications: [{
      id: 1001,
      title: 'Đến giờ ôn từ vựng',
      body: 'Mở Sổ từ TOEIC và ôn các thẻ đến hạn hôm nay.',
      schedule: { on: { hour, minute }, allowWhileIdle: true },
    }] });
    return { ok: true };
  } catch (e) { return { ok: false, reason: String(e.message || e) }; }
}

export function onAndroidBack(handler) {
  const App = plugin('App');
  if (App) App.addListener('backButton', handler);
}
export function exitApp() { plugin('App')?.exitApp(); }
