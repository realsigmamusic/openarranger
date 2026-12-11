// ==================================================================================================
// STYLE ENGINE — conversões e consultas sobre o style ativo
// ==================================================================================================
// "Style" é o arquivo de acompanhamento (MIDI + JSON de seções). Este módulo sabe converter
// entre compassos/ticks/segundos e sabe responder "quais eventos tem o compasso N da seção X".
// Depende só de `state` (leitura) — não altera nada aqui, por isso é fácil de testar e confiar.

import { state } from './state.js';

/** Converte um número de compasso (1-based) para o tick absoluto onde ele começa. */
export function barToTick(bar) {
	const ticksPerBeat = state.stylePPQ * (4 / state.beatType);
	return (bar - 1) * ticksPerBeat * state.beatsPerBar;
}

/** Converte uma duração em ticks para segundos, no BPM atual. */
export function ticksToSeconds(t) {
	return (t / state.stylePPQ) * (60 / state.bpm) / state.beatUnitFactor;
}

/** Retorna { startTick, endTick, lengthTicks } de uma seção (ex: "Main A"), ou null se não existir. */
export function getSectionRange(sectionName) {
	const def = state.styleData?.sections?.[sectionName];
	if (!def) return null;
	const startTick = barToTick(def.startBar);
	const endTick = barToTick(def.endBar);
	return { startTick, endTick, lengthTicks: endTick - startTick };
}

/** Eventos Rhythm de um compasso específico dentro de uma seção, com tick relativo ao compasso. */
export function getBarEvents(sectionName, barIndex) {
	const range = getSectionRange(sectionName);
	if (!range || !state.styleMidiEvents) return [];

	const barStart = range.startTick + barIndex * state.barLengthTicks;
	const barEnd = barStart + state.barLengthTicks;

	return state.styleMidiEvents
		.filter(e => e.tick >= barStart && e.tick < barEnd)
		.map(e => ({ ...e, relativeTick: e.tick - barStart }));
}

/** Igual a getBarEvents, mas para o canal SubRhythm. */
export function getBarEventsSub(sectionName, barIndex) {
	const range = getSectionRange(sectionName);
	if (!range || !state.styleMidiEventsSub) return [];

	const barStart = range.startTick + barIndex * state.barLengthTicks;
	const barEnd = barStart + state.barLengthTicks;

	return state.styleMidiEventsSub
		.filter(e => e.tick >= barStart && e.tick < barEnd)
		.map(e => ({ ...e, relativeTick: e.tick - barStart }));
}

/** Quantos compassos tem uma seção. */
export function sectionBarCount(sectionName) {
	const range = getSectionRange(sectionName);
	if (!range) return 1;
	return Math.round(range.lengthTicks / state.barLengthTicks);
}

/** Extrai a letra da variação de uma seção ("Main A" → "A", "Fill In AB" → "B", "Break C" → "C"). */
export function getSectionLetter(section) {
	if (!section) return null;
	const trans = section.match(/^Fill In ([A-D])([A-D])$/);
	if (trans) return trans[2];
	const single = section.match(/ ([A-D])$/);
	return single ? single[1] : null;
}

/**
 * Resolve qual virada (Fill In) tocar na transição de `fromVar` para `toVar` ('A'..'D'),
 * respeitando fallbacks para estilos com viradas parciais ou legados:
 *   1. Fill In <fromVar><toVar>  (ex.: "Fill In AB")
 *   2. Fill In <toVar><toVar>    (ex.: "Fill In BB")
 *   3. Fill In <toVar>           (ex.: "Fill In B" — formato legado)
 *   4. Fill In <fromVar><fromVar> (ex.: "Fill In AA")
 *   5. Fill In <fromVar>         (ex.: "Fill In A" — formato legado)
 * Retorna o nome da seção encontrada, ou null se não houver nenhuma virada disponível.
 */
export function resolveFillSection(fromVar, toVar) {
	const sections = state.styleData?.sections;
	if (!sections) return null;

	const candidates = [
		`Fill In ${fromVar}${toVar}`,
		`Fill In ${toVar}${toVar}`,
		`Fill In ${toVar}`,
		`Fill In ${fromVar}${fromVar}`,
		`Fill In ${fromVar}`,
	];

	for (const name of candidates) {
		if (sections[name]) return name;
	}
	return null;
}

/**
 * Resolve qual Break tocar para a variação `variation` ('A'..'D'), com fallback para "Break" legado:
 *   1. Break <variation> (ex.: "Break B")
 *   2. Break             (formato legado)
 */
export function resolveBreakSection(variation) {
	const sections = state.styleData?.sections;
	if (!sections) return null;
	if (variation && sections[`Break ${variation}`]) return `Break ${variation}`;
	if (sections['Break']) return 'Break';
	return null;
}

/**
 * Resolve qual seção de virada corresponde a um botão genérico `Fill In X` clicado na grade,
 * considerando a variação atual (`fromVar`) e o destino `X`:
 *   1. Fill In <fromVar><X> (ex.: estando em A e clicando Fill In B → "Fill In AB")
 *   2. Fill In <X><X>        (ex.: "Fill In BB")
 *   3. Fill In <X>           (ex.: "Fill In B" legado)
 */
export function resolveFillButtonTarget(targetLetter, fromVar = null) {
	const sections = state.styleData?.sections;
	if (!sections) return null;
	const origin = fromVar || getSectionLetter(state.currentSection) || getSectionLetter(state.returnSection) || targetLetter;
	const candidates = [
		`Fill In ${origin}${targetLetter}`,
		`Fill In ${targetLetter}${targetLetter}`,
		`Fill In ${targetLetter}`,
	];
	for (const name of candidates) {
		if (sections[name]) return name;
	}
	return null;
}

/** Verifica se existe alguma virada contextual ou legada capaz de atender ao botão `Fill In <letter>`. */
export function hasFillForLetter(letter) {
	const sections = state.styleData?.sections;
	if (!sections) return false;
	if (sections[`Fill In ${letter}`] || sections[`Fill In ${letter}${letter}`]) return true;
	return ['A', 'B', 'C', 'D'].some(orig => !!sections[`Fill In ${orig}${letter}`]);
}

/** Verifica se existe algum Break contextual ("Break A".."Break D") ou legado ("Break"). */
export function hasAnyBreak() {
	const sections = state.styleData?.sections;
	if (!sections) return false;
	if (sections['Break']) return true;
	return ['A', 'B', 'C', 'D'].some(v => !!sections[`Break ${v}`]);
}

/**
 * Decide para onde ir automaticamente ao terminar uma seção (sem o usuário escolher):
 * Fill/Intro → vai para o Main de destino; Break → volta pro Main de origem;
 * Ending → para a música; qualquer outra (Main) → repete ela mesma (loop).
 */
export function autoRoute(section) {
	if (!section) return 'Main A';

	const transFill = section.match(/^Fill In ([A-D])([A-D])$/);
	if (transFill) return 'Main ' + transFill[2];

	const match = section.match(/ ([A-Za-z])$/);
	const letter = match ? match[1] : 'A';

	if (section.startsWith('Fill In ') || section.startsWith('Intro '))
		return 'Main ' + letter;
	if (section === 'Break' || /^Break [A-D]$/.test(section))
		return state.returnSection || ('Main ' + letter);
	if (section.startsWith('Ending '))
		return 'STOP';
	return section; // loop
}

/** Figura de tempo (ex: "8", "4.") → fator de conversão em semínimas. */
export function parseBeatUnit(val) {
	const s = String(val ?? 4).trim();
	const dotted = s.endsWith('.');
	const base = parseInt(s, 10);
	if (!base || base <= 0) return 1;
	let factor = 4 / base; // semínimas por beat
	if (dotted) factor *= 1.5; // pontuada = 1.5x
	return factor;
}

/** Converte segundos (relativos ao início do compasso) em ticks, no BPM atual. Inverso de ticksToSeconds. */
export function secondsToTicks(sec) {
	return sec * (state.bpm / 60) * state.stylePPQ * state.beatUnitFactor;
}

/** Duração de 1 pulso (tempo) em ticks, definida pelo beatUnit do style (sem beatUnit: semínima). */
export function pulseTicks() {
	return state.stylePPQ * state.beatUnitFactor;
}

/**
 * Fórmula de compasso { num, den } equivalente a um compasso de `ticks` ticks.
 * Começa pelo denominador do style e vai dobrando até o numerador ficar inteiro
 * (ex.: 6/8 com pulso pontuado, corte de 1 pulso → 3/8).
 */
export function timeSigForTicks(ticks) {
	for (let den = state.beatType; den <= 64; den *= 2) {
		const n = ticks / (state.stylePPQ * 4 / den);
		if (Math.round(n) > 0 && Math.abs(n - Math.round(n)) < 1e-6) return { num: Math.round(n), den };
	}
	return { num: Math.max(1, Math.round(ticks / (state.stylePPQ * 4 / state.beatType))), den: state.beatType };
}
