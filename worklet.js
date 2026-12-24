class Seam extends AudioWorkletProcessor {
constructor({ processorOptions: { code } }) {
super();
this.wasm = new WebAssembly.Instance(new WebAssembly.Module(code), {}).exports;
this.wasm.begin(sampleRate);
this.port.onmessage = ({ data }) => {
const w = this.wasm;
if (data.voice !== undefined) {
new Float32Array(w.memory.buffer, w.room(data.samples.length), data.samples.length).set(data.samples);
w.voice(data.voice, data.samples.length);
return;
}
const { cues, state } = data;
for (let i = 0; i + 3 < cues.length; i += 4) w.cue(cues[i], cues[i + 1], cues[i + 2], cues[i + 3]);
new Float32Array(w.memory.buffer, w.room(state.length), state.length).set(state);
w.state();
};
}
process(_, [out]) {
const n = out[0].length, at = this.wasm.render(n);
const sound = new Float32Array(this.wasm.memory.buffer, at, n * 2);
const l = out[0], r = out[1] || out[0];
for (let i = 0; i < n; i++) { l[i] = sound[i * 2]; r[i] = sound[i * 2 + 1]; }
return true;
}
}
registerProcessor('seam', Seam);
