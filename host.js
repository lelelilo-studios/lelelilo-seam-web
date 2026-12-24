const KEY = 'lelelilo-seam';
let ctx = null, node = null, early = [];
const edges = document.createElement('div');
edges.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
document.documentElement.append(edges);
window.__seam = {
packs: [],
hear(cues, state) {
if (node && ctx.state === 'running') node.port.postMessage({ cues: cues.slice(), state: state.slice() });
},
buzz(pattern) {
try { navigator.vibrate?.(Array.from(pattern)); } catch { /* this phone does not */ }
},
edges() {
const s = getComputedStyle(edges);
return Float32Array.of(parseFloat(s.paddingTop) || 0, parseFloat(s.paddingRight) || 0, parseFloat(s.paddingBottom) || 0, parseFloat(s.paddingLeft) || 0);
},
kept() { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } },
keep(text) { try { localStorage.setItem(KEY, text); } catch { /* nothing is kept */ } },
today() { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 60000) / 86400000); },
still: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
voices(list) { if (node) say(list); else early = list; },
};
function say(list) {
list.forEach(async ({ id, bytes, from, to }) => {
try {
const sound = await ctx.decodeAudioData(bytes.slice().buffer);
const samples = sound.getChannelData(0).slice(from * ctx.sampleRate, to * ctx.sampleRate);
node.port.postMessage({ voice: id, samples }, [samples.buffer]);
} catch { /* its stand-in is heard */ }
});
}
export async function sound(build) {
try {
const Context = window.AudioContext || window.webkitAudioContext;
if (!Context) return;
ctx = new Context({ latencyHint: 'interactive' });
const [code] = await Promise.all([
fetch(`./pkg/sound.wasm?v=${build}`).then(r => r.arrayBuffer()),
ctx.audioWorklet.addModule(`./worklet.js?v=${build}`),
]);
node = new AudioWorkletNode(ctx, 'seam', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { code } });
node.connect(ctx.destination);
say(early);
} catch (e) { node = null; console.warn('no sound: ' + e); }
}
const wake = () => { if (ctx && ctx.state !== 'running' && document.visibilityState === 'visible') ctx.resume().catch(() => {}); };
for (const type of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(type, wake, { passive: true });
document.addEventListener('visibilitychange', () => {
if (!ctx) return;
if (document.visibilityState === 'hidden') ctx.suspend().catch(() => {}); else wake();
});
