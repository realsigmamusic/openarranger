// EQ GLOBAL — 3 bandas + highpass/lowpass na saída (Rhythm + SubRhythm juntos)
// Para adaptar o som ao ambiente/PA sem mexer nos samples do kit.
import { state } from './state.js';

const KEY = 'eq-global';
export const EQ_DEFAULT = { hpf: 20, low: 0, mid: 0, high: 0, lpf: 20000 };
let nodes = null;

export function loadEq() {
	try { return { ...EQ_DEFAULT, ...JSON.parse(localStorage.getItem(KEY)) }; }
	catch { return { ...EQ_DEFAULT }; }
}

/** Monta a cadeia e devolve o nó de entrada; os dois canais ligam nele. */
export function buildEqChain(ctx) {
	const v = loadEq();
	const mk = (type, freq, gain = 0) => {
		const f = ctx.createBiquadFilter();
		f.type = type; f.frequency.value = freq; f.gain.value = gain;
		return f;
	};
	nodes = {
		hpf: mk('highpass', v.hpf),
		low: mk('lowshelf', 100, v.low),
		mid: mk('peaking', 1000, v.mid),
		high: mk('highshelf', 8000, v.high),
		lpf: mk('lowpass', v.lpf),
	};
	nodes.mid.Q.value = 0.9;
	nodes.hpf.connect(nodes.low).connect(nodes.mid).connect(nodes.high)
		.connect(nodes.lpf).connect(ctx.destination);
	return nodes.hpf;
}

export function applyEq(v) {
	localStorage.setItem(KEY, JSON.stringify(v));
	if (!nodes) return;
	const t = state.audioCtx.currentTime;
	nodes.hpf.frequency.setTargetAtTime(v.hpf, t, 0.03);
	nodes.low.gain.setTargetAtTime(v.low, t, 0.03);
	nodes.mid.gain.setTargetAtTime(v.mid, t, 0.03);
	nodes.high.gain.setTargetAtTime(v.high, t, 0.03);
	nodes.lpf.frequency.setTargetAtTime(v.lpf, t, 0.03);
}
