// ==================================================================================================
// EVENTS — liga os elementos da tela (botões, selects, sliders) às funções dos outros módulos
// ==================================================================================================
// Este arquivo não tem lógica própria: só "aperta os parafusos" entre o HTML e o resto do app.
// Se quiser saber o que acontece quando o usuário clica em algo, comece por aqui.

import { state } from './state.js';
import { dbSave } from './persistence.js';
import { saveStyle, saveKit, syncStyleManifest, openLibrary, closeLibrary } from './library.js';
import { setStatus, showDebugInfo, updateLcdDisplay } from './ui.js';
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
import { wireSoundcheck } from './soundcheck.js';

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
	document.getElementById('btn-tap').addEventListener('click', processTap);

	// Tocar no LCD escolhe. Style: a lista nativa abre direto, um toque só.
	// Kits: as duas linhas são um botão só e abrem o painel com os dois
	// selects — linha pequena demais para ser alvo separado de cada canal.
	const openPicker = (id) => { document.getElementById(id).style.display = 'flex'; };
	const closePicker = (id) => { document.getElementById(id).style.display = 'none'; };
	document.getElementById('lcd-style').addEventListener('click', () => {
		const sel = document.getElementById('style-select');
		try { sel.showPicker(); } catch { sel.focus(); sel.click(); }
	});
	document.getElementById('lcd-kits').addEventListener('click', () => openPicker('kit-modal'));
	document.getElementById('close-kit').addEventListener('click', () => closePicker('kit-modal'));
	document.getElementById('kit-modal').addEventListener('click', e => {
		if (e.target.id === 'kit-modal') closePicker('kit-modal'); // toque fora da caixa fecha
	});
	// Dock é destino, não foco: depois do toque, o teclado volta a ser do app
	document.querySelectorAll('.dock button').forEach(btn =>
		btn.addEventListener('click', () => btn.blur()));

	bpmInput.addEventListener('change', (e) => {
		let val = parseInt(e.target.value, 10);
		if (isNaN(val)) val = 120;
		requestBpmChange(val);
	});

	// Import único: um botão para .style e .kit, o app separa pela extensão.
	// Kits primeiro: se o style importado declara um kit que veio junto, ele já encontra o kit.
	document.getElementById('btn-import').addEventListener('click', () => document.getElementById('input-import').click());
	document.getElementById('input-import').addEventListener('change', async e => {
		const files = [...e.target.files];
		e.target.value = '';
		const kits = files.filter(f => f.name.toLowerCase().endsWith('.kit'));
		const styles = files.filter(f => f.name.toLowerCase().endsWith('.style'));
		const outros = files.length - kits.length - styles.length;
		for (const file of kits) {
			const entry = await loadKitFile(file);
			if (entry) {
				await saveKit(entry, file);
				// Se o style ativo declara este kit, ele já entra tocando no canal certo
				if (state.styleData) await applyLinkedKits(state.styleData);
			}
		}
		for (const file of styles) {
			const entry = await loadStyleFile(file);
			if (entry) await saveStyle(entry, file); // só salva o que carregou de verdade
		}
		if (styles.length) {
			updateStyleSelect(true);
			await syncStyleManifest(); // depois de aplicar, pra gravar o style ativo correto
		}
		if (outros) setStatus('Import: só arquivos .style e .kit.');
		updateLcdDisplay();
	});
	document.getElementById('style-select').addEventListener('change', async e => {
		const idx = parseInt(e.target.value);
		if (!isNaN(idx)) {
			applyStyle(idx);
			await dbSave('style:active', idx);
			updateLcdDisplay();
		}
	});
	document.getElementById('kit-select-rhythm').addEventListener('change', async e => {
		const [ki, si] = e.target.value.split(':').map(Number);
		if (!isNaN(ki)) { await applyKit(ki, si, 'rhythm'); updateLcdDisplay(); }
	});
	document.getElementById('kit-select-sub').addEventListener('change', async e => {
		const [ki, si] = e.target.value.split(':').map(Number);
		if (!isNaN(ki)) { await applyKit(ki, si, 'sub'); updateLcdDisplay(); }
	});
	document.getElementById('btn-record').addEventListener('click', toggleRecording);
	document.getElementById('btn-play-recording').addEventListener('click', toggleRecordingPlayback);
	document.getElementById('btn-debug').addEventListener('click', showDebugInfo);
	document.getElementById('btn-controls').addEventListener('click', openControls);
	wireEq();
	wireSoundcheck();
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

	document.querySelectorAll('.grid-container .btn').forEach(btn => {
		btn.addEventListener('click', e => {
			requestSection(e.target.closest('[data-section]')?.dataset.section);
		});
	});

	document.getElementById('btn-var-plus').addEventListener('click', () => changeVariation(1));
	document.getElementById('btn-var-minus').addEventListener('click', () => changeVariation(-1));
}

// ---------- EQ global (faders na tela Soundcheck) ----------
const EQ_ROWS = [
	['hpf', 'Hipass', 20, 500, v => `${Math.round(v)} Hz`],
	['low', '100 Hz', -16, 16, v => `${v > 0 ? '+' : ''}${v.toFixed(1)} dB`],
	['mid', '1 kHz', -16, 16, v => `${v > 0 ? '+' : ''}${v.toFixed(1)} dB`],
	['high', '8 kHz', -16, 16, v => `${v > 0 ? '+' : ''}${v.toFixed(1)} dB`],
	['lpf', 'Lowpass', 3000, 20000, v => `${(v / 1000).toFixed(1)} kHz`],
];

function wireEq() {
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
			input.blur(); // foco não fica no fader: atalhos do app voltam a valer
		});
		row.append(input, out);
		box.append(row);
		sliders[key] = { input, out, fmt };
	}
	document.getElementById('eq-reset').addEventListener('click', e => {
		e.currentTarget.blur();
		Object.assign(values, EQ_DEFAULT);
		for (const [key] of EQ_ROWS) {
			sliders[key].input.value = values[key];
			sliders[key].out.textContent = sliders[key].fmt(values[key]);
		}
		applyEq(values);
	});
}
