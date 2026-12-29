/** Above everything in your app, because it is about your app. */
const LAYER = 2_147_483_000;

export const STYLES = `
:host {
  --back: #ffffff; --soft: #f4f5f8; --line: #dcdfe8; --text: #1a1e2c; --faint: #5b6275;
  --yes: #15703a; --no: #c0262d; --unknown: #96500a; --accent: #4338ca;
  color-scheme: light; color: var(--text); text-align: left;
  font: 13px/1.5 ui-sans-serif, system-ui, -apple-system, sans-serif;
}
@media (prefers-color-scheme: dark) {
  :host {
    --back: #10131b; --soft: #191d28; --line: #2a3040; --text: #e7eaf2; --faint: #98a1b6;
    --yes: #4ade97; --no: #ff8a94; --unknown: #f2bd5d; --accent: #a5adff; color-scheme: dark;
  }
}
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
h2, p, ul { margin: 0; padding: 0; }
button, input { font: inherit; color: inherit; border: 1px solid var(--line); border-radius: 7px; background: var(--soft); padding: 3px 10px; }
button { cursor: pointer; white-space: nowrap; }
button:hover { border-color: var(--faint); }
button[aria-pressed="true"] { border-color: var(--accent); color: var(--accent); }
:is(button, input, .list):focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.open { position: fixed; z-index: ${LAYER}; right: 16px; bottom: 16px; border-radius: 999px; padding: 7px 14px; background: var(--back); box-shadow: 0 8px 24px -8px #0008; font-weight: 600; }
.open[data-tone="no"] { color: var(--no); }
.open[data-tone="unknown"] { color: var(--unknown); }
.panel { position: fixed; z-index: ${LAYER}; inset: auto 12px 12px; height: min(420px, calc(100dvh - 24px)); display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--line); border-radius: 12px; background: var(--back); box-shadow: 0 24px 64px -20px #000a; }
.head, .pretend { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--line); }
.head h2 { font-size: 13px; }
.head .state { flex: 1; min-width: 120px; color: var(--faint); overflow-wrap: anywhere; }
.head .state[data-tone="no"] { color: var(--no); }
.pretend { color: var(--faint); }
.switch { display: flex; flex-wrap: wrap; gap: 6px; }
.warning { padding: 8px 12px; border-bottom: 1px solid var(--line); color: var(--unknown); background: color-mix(in srgb, var(--unknown) 10%, transparent); }
.tabs { padding: 8px 12px; border-bottom: 1px solid var(--line); }
.view { flex: 1; min-height: 0; display: flex; }
.view > * { flex: 1; min-width: 0; min-height: 0; }
.answers { display: flex; flex-direction: column; }
.answers input { margin: 8px 12px; background: var(--back); }
.list { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; }
.list ul { list-style: none; }
.list li { display: flex; flex-wrap: wrap; gap: 2px 14px; padding: 5px 12px; border-bottom: 1px solid var(--line); border-left: 3px solid var(--line); font: 12px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; overflow-wrap: anywhere; }
.list li span:first-child:not(:last-child) { color: var(--faint); }
.answers li span:nth-child(2) { min-width: 28ch; }
.list li[data-tone="yes"] { border-left-color: var(--yes); }
.list li[data-tone="no"] { border-left-color: var(--no); }
.list li[data-tone="unknown"] { border-left-color: var(--unknown); }
.empty { padding: 24px 12px; text-align: center; color: var(--faint); }
@media (pointer: coarse) { button, input { min-height: 40px; } }
@media (max-width: 520px) { .panel { height: min(560px, calc(100dvh - 24px)); } .head .state { order: 1; flex-basis: 100%; } .head h2 { flex: 1; } }
`;
