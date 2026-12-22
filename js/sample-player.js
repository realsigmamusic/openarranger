// ==================================================================================================
// SAMPLE PLAYER — dispara samples via Web Audio API, e controla play/stop
// ==================================================================================================

import { state } from './state.js';
import { setStatus, updateUI, startCounterLoop, stopCounterLoop, setBeatDisplay } from './ui.js';
import { startBar, scheduler } from './scheduler.js';
import { stopRecording } from './recorder.js';
import { buildEqChain } from './eq.js';

/** Cria o AudioContext e os canais de volume (Rhythm/SubRhythm), se ainda não existirem. */
export function initAudio() {
	if (state.audioCtx?.state === 'suspended') {
		// Contexto criado sem gesto do usuário (ex.: semeadura de fábrica na abertura)
		// nasce suspenso no celular: sem resume, o app toca em silêncio.
		state.audioCtx.resume();
	}
	if (!state.audioCtx) {
		state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
		const eqIn = buildEqChain(state.audioCtx);
		state.masterGain = state.audioCtx.createGain();
		state.masterGain.gain.value = state.masterVolume;
		state.masterGain.connect(eqIn);
		state.masterGainSub = state.audioCtx.createGain();
		state.masterGainSub.gain.value = state.masterVolumeSub;
		state.masterGainSub.connect(eqIn);
	}
}

// Vozes soando, por canal+off_by SFZ (semântica padrão: o off_by fica na peça
// que morre — ex: chimbal aberto com off_by=2 é cortado por quem tem group=2).
// Chave: `${role}:${offBy}` → Set de { src, gain }
const activeVoices = new Map();

/** Corta uma voz com fade curtinho, para não clicar, no tempo dado. */
function fadeVoice(voice, time, timeConstant = 0.005) {
	voice.gain.gain.cancelScheduledValues(time);
	voice.gain.gain.setTargetAtTime(0, time, timeConstant);
	try { voice.src.stop(time + 0.2); } catch (e) { /* já pode ter parado */ }
}

/** Corta (com fade curtinho, para não clicar) as vozes do grupo no tempo dado. */
function chokeGroup(role, group, time) {
	const voices = activeVoices.get(`${role}:${group}`);
	if (!voices) return;
	for (const voice of voices) fadeVoice(voice, time);
	voices.clear();
}

// Vozes em loop (loop_continuous/loop_sustain), por canal+nota. Sem isto elas
// nunca expirariam: o app descarta os note-offs do style, então não há "soltar
// a tecla" para encerrar o loop — nem o Stop as pararia.
const loopedVoices = new Map();

/** Encerra todas as vozes em loop no tempo dado (Stop / fim de Ending). */
function stopLoopedVoices(time) {
	for (const voices of loopedVoices.values()) {
		for (const voice of voices) fadeVoice(voice, time, 0.03);
		voices.clear();
	}
}

/**
 * Toca uma nota de um canal ('rhythm' ou 'sub') no tempo dado, aplicando os
 * parâmetros SFZ da region: volume (dB), tune (cents), group/off_by e loop.
 * Devolve a fonte criada (ou null se o canal/nota não estiver carregado).
 */
export function playRegion(role, note, velocity, time, durationSec = null) {
	const buffersObj = role === 'rhythm' ? state.kitBuffers : state.kitBuffersSub;
	const regionsObj = role === 'rhythm' ? state.kitRegions : state.kitRegionsSub;
	const loaded = role === 'rhythm' ? state.kitLoaded : state.kitLoadedSub;
	const destGain = role === 'rhythm' ? state.masterGain : state.masterGainSub;
	if (!loaded || !buffersObj[note] || !destGain) return null;

	const region = regionsObj[note] ?? {};
	const buffer = buffersObj[note];
	const src = state.audioCtx.createBufferSource();
	const gain = state.audioCtx.createGain();
	src.buffer = buffer;

	// tune: cents → playbackRate (também encurta/alonga o sample, como nos players SFZ)
	const playbackRate = region.tune ? Math.pow(2, region.tune / 1200) : 1;
	if (region.tune) src.playbackRate.setValueAtTime(playbackRate, time);

	// loop: loop_continuous/loop_sustain repetem entre loop_start e loop_end
	// (frames do arquivo original → segundos pela taxa original, se conhecida).
	// Qualquer outro valor (one_shot, no_loop, ou o inválido "normal" de kits
	// antigos) toca uma vez só, como manda a especificação SFZ.
	const looping = region.loopMode === 'loop_continuous' || region.loopMode === 'loop_sustain';
	if (looping) {
		const rate = region.sampleRate || buffer.sampleRate;
		src.loop = true;
		src.loopStart = Math.min((region.loopStart ?? 0) / rate, buffer.duration);
		src.loopEnd = region.loopEnd != null ? Math.min(region.loopEnd / rate, buffer.duration) : buffer.duration;
		if (src.loopEnd <= src.loopStart) { src.loopStart = 0; src.loopEnd = buffer.duration; }
	}

	// volume: curva de velocity × ganho da region em dB
	const volume = Math.pow(velocity / 127, 2) * Math.pow(10, (region.volume ?? 0) / 20);
	gain.gain.setValueAtTime(volume, time);
	src.connect(gain);
	gain.connect(destGain);

	// group: esta nota corta as vozes que declararam off_by igual ao grupo dela
	if (region.group != null) chokeGroup(role, region.group, time);

	const voice = { src, gain };

	// Registra a voz pelo off_by dela, para um group futuro poder cortá-la
	if (region.offBy != null) {
		const key = `${role}:${region.offBy}`;
		if (!activeVoices.has(key)) activeVoices.set(key, new Set());
		activeVoices.get(key).add(voice);
	}

	if (looping) {
		const key = `${role}:${note}`;
		// Retrigger da mesma nota encerra o loop anterior em vez de empilhar
		const previous = loopedVoices.get(key);
		if (previous) {
			for (const old of previous) fadeVoice(old, time, 0.03);
			previous.clear();
		}
		if (!loopedVoices.has(key)) loopedVoices.set(key, new Set());
		loopedVoices.get(key).add(voice);
		// Teto de segurança: sem o gate (duração) da nota do style, o loop
		// desvaneceria para sempre. Por enquanto ele vive no máximo a duração
		// original do sample; encerrar exatamente no fim da nota é o próximo
		// passo (exige guardar os note-offs no parser/scheduler).
		// Gate: loop dura enquanto a "tecla" está pressionada (duração da
		// nota no style); sem duração conhecida, teto = duração do sample.
		const releaseTime = durationSec != null
			? time + durationSec
			: time + buffer.duration / playbackRate;
		gain.gain.setTargetAtTime(0, releaseTime, 0.03);
		try { src.stop(releaseTime + 0.2); } catch (e) { /* já pode ter parado */ }
	}

	src.onended = () => {
		if (region.offBy != null) activeVoices.get(`${role}:${region.offBy}`)?.delete(voice);
		if (looping) loopedVoices.get(`${role}:${note}`)?.delete(voice);
	};

	src.start(time);
	return src;
}

/** Toca uma nota do kit Rhythm no tempo dado (audioCtx.currentTime). Registra a nota se gravando. */
export function triggerSample(note, velocity, time, durationSec = null) {
	if (state.isRecording) {
		state.recordEvents.push({ time, note, velocity, role: 'rhythm', channel: state.drumChannels[0] ?? 9 });
	}
	playRegion('rhythm', note, velocity, time, durationSec);
}

/** Igual a triggerSample, mas para o kit SubRhythm. */
export function triggerSampleSub(note, velocity, time, durationSec = null) {
	if (state.isRecording) {
		state.recordEvents.push({ time, note, velocity, role: 'sub', channel: state.drumChannelsSub[0] ?? 8 });
	}
	playRegion('sub', note, velocity, time, durationSec);
}

/** Botão Start/Stop principal: liga ou desliga o arranjador. */
export function togglePlay() {
	if (!state.styleLoaded) {
		setStatus('Carregue um estilo primeiro!');
		return;
	}
	initAudio();
	if (!state.isPlaying) {
		state.isPlaying = true;
		state.barLengthTicks = state.stylePPQ * (4 / state.beatType) * state.beatsPerBar; // garante inicializado
		state.nextSection = state.currentSection;
		startBar(state.currentSection, 0, state.audioCtx.currentTime + 0.05);
		document.getElementById('btn-play').innerText = 'Stop';
		document.getElementById('btn-play').classList.add('playing');
		scheduler();
		startCounterLoop();
	} else {
		state.isPlaying = false;
		stopLoopedVoices(state.audioCtx.currentTime);
		clearTimeout(state.timerId);
		stopCounterLoop();
		document.getElementById('btn-play').innerText = 'Start';
		document.getElementById('btn-play').classList.remove('playing');
		setBeatDisplay(null);
		state.recordArmed = false;
		if (state.isRecording) stopRecording();
	}
}

/** Agenda a parada do arranjador para um instante futuro exato (usado ao terminar uma Ending). */
export function scheduleStop(atTime) {
	stopLoopedVoices(atTime);
	const delay = Math.max(0, (atTime - state.audioCtx.currentTime) * 1000);
	setTimeout(() => {
		state.isPlaying = false;
		clearTimeout(state.timerId);
		stopCounterLoop();
		document.getElementById('btn-play').innerText = 'Start';
		document.getElementById('btn-play').classList.remove('playing');
		setBeatDisplay(null);
		state.recordArmed = false;
		if (state.isRecording) stopRecording();
		updateUI();
	}, delay);
}
