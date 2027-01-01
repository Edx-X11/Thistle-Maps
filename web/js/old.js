/* Runs first, and in the plainest words, so an engine that's too old to draw the map can at least say so. */
(function () {
  var ok = false; try { ok = !!(window.AbortSignal && AbortSignal.any && AbortSignal.timeout && window.CSS && CSS.supports('selector(:has(a))') && 'noModule' in document.createElement('script')); } catch (e) { ok = false; }
  if (ok) return; var android = /Android/.test(navigator.userAgent) && /ThistleMaps/.test(navigator.userAgent);
  document.addEventListener('DOMContentLoaded', function () { var b = document.getElementById('body'); if (b && !b.childNodes.length) b.innerHTML = '<h1>This needs something newer</h1><p class="note">' + (android ? 'Thistle Maps draws with Android System WebView, and the one on this phone is too old. Update "Android System WebView" and Chrome in your app store, then open this again.' : 'This browser is too old to draw the map. Update it, or try another one.') + '</p>'; });
  if (window.ThistleAndroid) window.ThistleAndroid.post('{"op":"check","text":"too old"}');
})();
