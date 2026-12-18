// ==================================================================================================
// EVENTS — liga os elementos da tela (botões, selects, sliders) às funções dos outros módulos
// ==================================================================================================
// Este arquivo não tem lógica própria: só "aperta os parafusos" entre o HTML e o resto do app.
// Se quiser saber o que acontece quando o usuário clica em algo, comece por aqui.

import { state } from './state.js';
import { dbSave } from './persistence.js';
import { saveStyle, saveKit, syncStyleManifest, openLibrary, closeLibrary } from './library.js';
import { setStatus, showDebugInfo } from './ui.js';
import { makeLongPress } from './utils.js';
import { togglePlay } from './sample-player.js';
import { applyStyle, updateStyleSelect, loadStyleFile } from './style-loader.js';
import { applyKit, loadKitFile, applyLinkedKits } from './kit-loader.js';
import { requestBpmChange, toggleRecording, toggleRecordingPlayback } from './recorder.js';
import { processTap } from './tap-tempo.js';
import { requestResync } from './resync.js';
import { requestSection, changeVariation, cancelTransition } from './sections.js';
import { openControls, resetBpm } from './controls.js';
import { isPedalConnected } from './midi-controls.js';
import { loadEq, applyEq, EQ_DEFAULT } from './eq.js';
import { initAudio } from './sample-player.js';

export function wireUpEvents() {
	// Select focado captura todas as teclas (ver isTypingTarget em controls.js) e
	// nenhum atalho responde. Depois de escolher, o foco volta para a página e o
	// teclado volta a ser do app: select é configuração, teclado é performance.
	document.querySelectorAll('select').forEach(sel => {
		sel.addEventListener('change', () => sel.blur());
	});

	document.getElementById('volume-slider-rhythm').addEventListener('input', e => {
		state.masterVolume = parseInt(e.target.value, 10) / 100;
		if (state.masterGain) state.masterGain.gain.value = state.masterVolume;
	});
	document.getElementById('volume-slider-sub').addEventListener('input', e => {
		state.masterVolumeSub = parseInt(e.target.value, 10) / 100;
		if (state.masterGainSub) state.masterGainSub.gain.value = state.masterVolumeSub;
	});

	document.getElementById('quantization').addEventListener('change', e => {
		state.quantization = e.target.value;
	});
	document.getElementById('btn-play').addEventListener('click', togglePlay);
	document.getElementById('btn-resync').addEventListener('click', requestResync);
	document.getElementById('btn-cancel').addEventListener('click', cancelTransition);

	const bpmInput = document.getElementById('bpm-display');

	makeLongPress(document.getElementById('bpm-plus'), () => {
		requestBpmChange((state.isRecording && state.isPlaying ? (state.pendingBpm ?? state.bpm) : state.bpm) + 1);
	});

	makeLongPress(document.getElementById('bpm-minus'), () => {
		requestBpmChange((state.isRecording && state.isPlaying ? (state.pendingBpm ?? state.bpm) : state.bpm) - 1);
	});

	document.getElementById('bpm-reset')?.addEventListener('click', resetBpm);
	document.getElementById('beat-indicator').addEventListener('click', processTap);
	document.getElementById('beat-indicator').title = 'Toque para fazer tap tempo';

	bpmInput.addEventListener('change', (e) => {
		let val = parseInt(e.target.value, 10);
		if (isNaN(val)) val = 120;
		requestBpmChange(val);
	});

	document.getElementById('btn-load-kit').addEventListener('click', () => document.getElementById('input-kit').click());
	document.getElementById('btn-add-style').addEventListener('click', () => document.getElementById('input-style').click());
	document.getElementById('input-style').addEventListener('change', async e => {
		for (const file of e.target.files) {
			const entry = await loadStyleFile(file);
			if (entry) await saveStyle(entry, file); // só salva o que carregou de verdade
		}
		e.target.value = '';
		updateStyleSelect(true);
		await syncStyleManifest(); // depois de aplicar, pra gravar o style ativo correto
	});
	document.getElementById('style-select').addEventListener('change', async e => {
		const idx = parseInt(e.target.value);
		if (!isNaN(idx)) {
			applyStyle(idx);
			await dbSave('style:active', idx);
		}
	});
	document.getElementById('kit-select-rhythm').addEventListener('change', async e => {
		const [ki, si] = e.target.value.split(':').map(Number);
		if (!isNaN(ki)) await applyKit(ki, si, 'rhythm');
	});
	document.getElementById('kit-select-sub').addEventListener('change', async e => {
		const [ki, si] = e.target.value.split(':').map(Number);
		if (!isNaN(ki)) await applyKit(ki, si, 'sub');
	});
	document.getElementById('btn-record').addEventListener('click', toggleRecording);
	document.getElementById('btn-play-recording').addEventListener('click', toggleRecordingPlayback);
	document.getElementById('btn-debug').addEventListener('click', showDebugInfo);
	document.getElementById('btn-controls').addEventListener('click', openControls);
	wireEq();
	document.getElementById('btn-library').addEventListener('click', openLibrary);
	document.getElementById('close-library').addEventListener('click', closeLibrary);
	document.getElementById('library-modal').addEventListener('click', e => {
		if (e.target.id === 'library-modal') closeLibrary(); // toque fora da caixa fecha
	});
	document.getElementById('close-debug').addEventListener('click', () =>
		document.getElementById('debug-modal').style.display = 'none');

	// Atualizar o app (standalone no celular não tem F5): pede a versão nova ao
	// service worker e recarrega. Recarregar para a música e desconecta o pedal,
	// então nesses casos pede confirmação antes.
	document.getElementById('btn-update-app').addEventListener('click', async () => {
		const avisos = [];
		if (state.isPlaying) avisos.push('a música vai parar');
		if (isPedalConnected()) avisos.push('o pedal MIDI vai desconectar');
		if (avisos.length > 0 && !confirm(`Atualizar agora? ${avisos.join(' e ')}.`)) return;
		try {
			const reg = await navigator.serviceWorker?.getRegistration();
			await reg?.update();
		} catch { /* sem service worker (Live Server), recarregar já basta */ }
		location.reload();
	});

	document.getElementById('input-kit').addEventListener('change', async e => {
		const file = e.target.files[0];
		if (file) {
			const entry = await loadKitFile(file);
			if (entry) {
				await saveKit(entry, file);
				// Se o style ativo declara este kit, ele já entra tocando no canal certo
				if (state.styleData) await applyLinkedKits(state.styleData);
			}
		}
		e.target.value = '';
	});

	document.querySelectorAll('.grid-container .btn').forEach(btn => {
		btn.addEventListener('click', e => {
			requestSection(e.target.closest('[data-section]')?.dataset.section);
		});
	});

	document.getElementById('btn-var-plus').addEventListener('click', () => changeVariation(1));
	document.getElementById('btn-var-minus').addEventListener('click', () => changeVariation(-1));
}

// ---------- EQ global ----------
const EQ_ROWS = [
	['hpf', 'Hipass', 20, 500, v => `${Math.round(v)} Hz`],
	['low', '100 Hz', -16, 16, v => `${v > 0 ? '+' : ''}${v.toFixed(1)} dB`],
	['mid', '1 kHz', -16, 16, v => `${v > 0 ? '+' : ''}${v.toFixed(1)} dB`],
	['high', '8 kHz', -16, 16, v => `${v > 0 ? '+' : ''}${v.toFixed(1)} dB`],
	['lpf', 'Lowpass', 3000, 20000, v => `${(v / 1000).toFixed(1)} kHz`],
];

function wireEq() {
	const modal = document.getElementById('eq-modal');
	const box = document.getElementById('eq-sliders');
	const values = loadEq();
	const sliders = {};
	for (const [key, label, min, max, fmt] of EQ_ROWS) {
		const row = document.createElement('label');
		row.className = 'eq-row';
		row.innerHTML = `<span>${label}</span>`;
		const input = document.createElement('input');
		input.type = 'range'; input.className = 'eq-fader'; input.min = min; input.max = max;
		input.step = key === 'hpf' || key === 'lpf' ? 1 : 0.5;
		input.value = values[key];
		const out = document.createElement('output');
		out.textContent = fmt(values[key]);
		input.addEventListener('input', () => {
			values[key] = Number(input.value);
			out.textContent = fmt(values[key]);
			applyEq(values);
		});
		input.title = 'Dois toques para zerar';
		// dblclick não é confiável no mobile: detecta dois toques rápidos na mão
		let lastTap = 0;
		input.addEventListener('pointerup', () => {
			const now = performance.now();
			if (now - lastTap < 350) {
				values[key] = EQ_DEFAULT[key];
				input.value = values[key];
				out.textContent = fmt(values[key]);
				applyEq(values);
				lastTap = 0;
			} else {
				lastTap = now;
			}
		});
		row.append(input, out);
		box.append(row);
		sliders[key] = { input, out, fmt };
	}
	document.getElementById('btn-eq').addEventListener('click', () => {
		initAudio();
		modal.style.display = 'flex';
	});
	document.getElementById('close-eq').addEventListener('click', () => modal.style.display = 'none');
	document.getElementById('eq-reset').addEventListener('click', () => {
		Object.assign(values, EQ_DEFAULT);
		for (const [key] of EQ_ROWS) {
			sliders[key].input.value = values[key];
			sliders[key].out.textContent = sliders[key].fmt(values[key]);
		}
		applyEq(values);
	});
}
