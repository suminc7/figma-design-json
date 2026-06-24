// A self-contained, dependency-free HTML page used as the Dev-Mode save window.
//
// Why raw HTML instead of the bundled (create-figma-plugin) UI: in codegen mode
// the bundled UI iframe renders BLANK, while Figma's own codegen docs use a raw
// inline-script iframe successfully. This page renders reliably and receives its
// data via postMessage:
//   main -> UI : { type: 'DATA', json, filename }
//   UI   -> main: { type: 'READY' }  (sent on load, so main can push data)
//
// No data is interpolated into this string (it arrives via postMessage), so
// there are no escaping concerns.
export const SAVE_WINDOW_HTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    margin: 0; padding: 12px; height: 100vh;
    display: flex; flex-direction: column;
    background: var(--figma-color-bg, #ffffff);
    color: var(--figma-color-text, #000000);
  }
  #hdr { font-size: 13px; font-weight: 700; margin-bottom: 8px; }
  #out {
    flex: 1; width: 100%;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 11px; line-height: 1.45; padding: 8px;
    border: 1px solid var(--figma-color-border, #e6e6e6); border-radius: 6px;
    resize: none;
    background: var(--figma-color-bg, #ffffff);
    color: var(--figma-color-text, #000000);
  }
  .row { display: flex; gap: 8px; margin-top: 8px; }
  button {
    flex: 1; padding: 9px; border: none; border-radius: 6px;
    font-size: 12px; font-weight: 600; cursor: pointer;
  }
  button:disabled { opacity: 0.5; cursor: default; }
  #save { background: var(--figma-color-bg-brand, #0d99ff); color: #ffffff; }
  #copy { background: var(--figma-color-bg-secondary, #ebebeb); color: var(--figma-color-text, #000000); }
  #fn { font-size: 11px; color: var(--figma-color-text-secondary, #888888); margin-top: 6px; text-align: center; }
</style>
</head>
<body>
  <div id="hdr">DS JSON Export</div>
  <textarea id="out" readonly spellcheck="false" placeholder="노드를 선택하면 JSON이 표시됩니다."></textarea>
  <div class="row">
    <button id="copy" disabled>Copy</button>
    <button id="save" disabled>Save .json</button>
  </div>
  <div id="fn"></div>
  <script>
    var out = document.getElementById('out');
    var fn = document.getElementById('fn');
    var save = document.getElementById('save');
    var copy = document.getElementById('copy');
    var DATA = '';
    var FILENAME = 'figma-design.json';

    onmessage = function (e) {
      var m = e.data && e.data.pluginMessage;
      if (!m || m.type !== 'DATA') return;
      DATA = m.json || '';
      FILENAME = m.filename || 'figma-design.json';
      out.value = DATA;
      fn.textContent = FILENAME;
      save.disabled = DATA === '';
      copy.disabled = DATA === '';
    };

    save.onclick = function () {
      if (DATA === '') return;
      var blob = new Blob([DATA], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = FILENAME;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };

    copy.onclick = function () {
      if (DATA === '') return;
      out.focus();
      out.select();
      try { document.execCommand('copy'); } catch (err) {}
      var label = copy.textContent;
      copy.textContent = 'Copied!';
      setTimeout(function () { copy.textContent = label; }, 1200);
    };

    parent.postMessage({ pluginMessage: { type: 'READY' } }, '*');
  </script>
</body>
</html>`
