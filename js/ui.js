// ==================================================================================================
// UI — tudo que só existe pra atualizar o que aparece na tela
// ==================================================================================================
// Nenhuma função aqui decide "o que" vai tocar — só reflete o `state` atual nos elementos do DOM.

import { state } from './state.js';
import {
	barToTick,
	sectionBarCount,
	autoRoute,
	hasFillForLetter,
	hasAnyBreak,
	resolveFillButtonTarget,
	resolveBreakSection,
	getSectionLetter,
} from './style-engine.js';

/** Escreve uma mensagem na barra de status (linha de baixo do visor). */
export function setStatus(msg) {
	document.getElementById('status-bar').innerText = msg;
}

/** Mapeia qualquer nome de seção interno (ex.: "Fill In AB", "Break B") para o data-section da grade. */
function gridButtonSection(sectionName) {
	if (!sectionName) return null;
	const trans = sectionName.match(/^Fill In ([A-D])([A-D])$/);
	if (trans) return `Fill In ${trans[2]}`;
	if (/^Break [A-D]$/.test(sectionName)) return 'Break';
	return sectionName;
}

/** Verifica se o botão da grade `btnSection` tem ao menos uma seção válida no style carregado. */
function isGridButtonAvailable(btnSection) {
	if (!state.styleLoaded) return true;
	const sections = state.styleData?.sections ?? {};
	const fillMatch = btnSection.match(/^Fill In ([A-D])$/);
	if (fillMatch) return hasFillForLetter(fillMatch[1]);
	if (btnSection === 'Break') return hasAnyBreak();
	return !!sections[btnSection];
}

/** Resolve qual seção real do style um botão da grade representa no contexto atual. */
function resolvedSectionForButton(btnSection) {
	if (!state.styleLoaded) return btnSection;
	const originVar = getSectionLetter(state.currentSection) || getSectionLetter(state.returnSection) || 'A';
	const fillMatch = btnSection.match(/^Fill In ([A-D])$/);
	if (fillMatch) return resolveFillButtonTarget(fillMatch[1], originVar) || btnSection;
	if (btnSection === 'Break') return resolveBreakSection(originVar) || btnSection;
	return btnSection;
}

/** Habilita/desabilita cada botão da grade conforme a seção existir no style carregado. */
export function updateButtonAvailability() {
	document.querySelectorAll('.grid-container .btn').forEach(btn => {
		const sec = btn.dataset.section;
		const has = isGridButtonAvailable(sec);
		btn.disabled = !has;
		btn.style.opacity = has ? '1' : '0.3';
	});
}

/**
 * Atualiza toda a grade de botões: qual está ativo, qual está "enfileirado" (queued),
 * e desabilita os que não existem no style atual.
 */
export function updateUI() {
	document.querySelectorAll('.grid-container .btn').forEach(b => {
		b.classList.remove('active', 'queued');
	});

	document.querySelectorAll('.grid-container .btn[data-section]').forEach(btn => {
		const sec = btn.dataset.section;
		const exists = isGridButtonAvailable(sec);
		btn.disabled = !exists;
		btn.classList.toggle('section-missing', !exists);
	});

	const activeGridSec = gridButtonSection(state.currentSection);
	const activeBtn = document.querySelector(`.grid-container .btn[data-section="${activeGridSec}"]`);
	if (activeBtn) activeBtn.classList.add('active');

	const autoDest = (state.currentSection.startsWith('Fill ') && state.targetMain)
		? state.targetMain
		: autoRoute(state.currentSection);
	if (autoDest && autoDest !== state.currentSection && autoDest !== 'STOP') {
		const autoGridSec = gridButtonSection(autoDest);
		const autoBtn = document.querySelector(`.grid-container .btn[data-section="${autoGridSec}"]`);
		if (autoBtn && !autoBtn.classList.contains('queued')) autoBtn.classList.add('queued');
	}

	if (state.nextSection !== state.currentSection && state.nextSection !== 'STOP') {
		const queuedGridSec = gridButtonSection(state.nextSection);
		const queuedBtn = document.querySelector(`.grid-container .btn[data-section="${queuedGridSec}"]`);
		if (queuedBtn) queuedBtn.classList.add('queued');
	}

	document.getElementById('btn-resync')?.classList.toggle('pending', state.resyncCutTick !== null);

	updateSectionCounters();
}

/** Atualiza o pequeno contador "total|compasso:beat" em cada botão da grade. */
export function updateSectionCounters() {
	const activeGridSec = gridButtonSection(state.currentSection);

	document.querySelectorAll('.grid-container .btn[data-section]').forEach(btn => {
		const sec = btn.dataset.section;

		let counter = btn.querySelector('.bar-counter');
		if (!counter) {
			counter = document.createElement('span');
			counter.className = 'bar-counter';
			btn.appendChild(counter);
		}

		if (!state.styleLoaded || !isGridButtonAvailable(sec)) {
			counter.textContent = '';
			return;
		}

		const resolved = sec === activeGridSec ? state.currentSection : resolvedSectionForButton(sec);
		const total = sectionBarCount(resolved);
		if (sec === activeGridSec && state.isPlaying) {
			const ticksPerBeat = state.stylePPQ * (4 / state.beatType);
			const beat = Math.floor(state.barTickOffset / ticksPerBeat) + 1;
			counter.textContent = `${total}|${state.currentBarIndexInSection + 1}:${beat}`;
		} else {
			counter.textContent = `${total}`;
		}
	});
}

let counterRafId = null;

/** Inicia o loop (requestAnimationFrame) que mantém os contadores dos botões inativos atualizados. */
export function startCounterLoop() {
	if (counterRafId) return;
	const loop = () => {
		if (!state.isPlaying) { counterRafId = null; return; }
		const activeGridSec = gridButtonSection(state.currentSection);
		// Só botões inativos — o ativo é gerenciado pelo scheduler
		document.querySelectorAll('.grid-container .btn[data-section]').forEach(btn => {
			if (btn.dataset.section === activeGridSec) return;
			const sec = btn.dataset.section;
			let counter = btn.querySelector('.bar-counter');
			if (!counter) {
				counter = document.createElement('span');
				counter.className = 'bar-counter';
				btn.appendChild(counter);
			}
			if (state.styleLoaded && isGridButtonAvailable(sec)) {
				const resolved = resolvedSectionForButton(sec);
				counter.textContent = `${sectionBarCount(resolved)}`;
			} else {
				counter.textContent = '';
			}
		});
		counterRafId = requestAnimationFrame(loop);
	};
	counterRafId = requestAnimationFrame(loop);
}

/** Para o loop de contadores e faz uma última atualização síncrona. */
export function stopCounterLoop() {
	if (counterRafId) { cancelAnimationFrame(counterRafId); counterRafId = null; }
	updateSectionCounters();
}

/** Mostra o painel "i": créditos do app e, abaixo, informações do style carregado. */
export function showDebugInfo() {
	if (!state.styleLoaded) {
		document.getElementById('debug-info').innerText = 'Nenhum style carregado.';
		document.getElementById('debug-modal').style.display = 'flex';
		return;
	}

	const totalBars = state.styleMidiEvents.length
		? Math.ceil(Math.max(...state.styleMidiEvents.map(e => e.tick)) / state.barLengthTicks)
		: '?';

	const sd = state.styleData || {};
	const kitAtual = (id) => document.getElementById(id)?.selectedOptions?.[0]?.textContent?.trim() || '—';
	let info = `Nome: ${state.styleName}\n`;
	info += `BPM do style: ${sd.bpm ?? '—'} (atual: ${state.bpm})\n`;
	info += `Fórmula de compasso: ${state.beatsPerBar}/${state.beatType}\n`;
	info += `beatUnit: ${sd.beatUnit ?? '— (semínima)'} (fator ${state.beatUnitFactor})\n`;
	info += `Rhythm: canal ${sd.Rhythm ?? (state.drumChannels[0] + 1)}\n`;
	info += `subRhythm: ${sd.subRhythm !== undefined ? `canal ${sd.subRhythm}` : '—'}\n`;
	info += `RhythmKit: ${sd.RhythmKit ?? '—'}\n`;
	info += `subRhythmKit: ${sd.subRhythmKit ?? '—'}\n`;
	info += `Kit Rhythm atual: ${kitAtual('kit-select-rhythm')}\n`;
	info += `Kit SubRhythm atual: ${kitAtual('kit-select-sub')}\n`;
	info += `PPQ: ${state.stylePPQ}\nTicks por compasso: ${state.barLengthTicks}\n`;
	info += `Eventos Rhythm: ${state.styleMidiEvents.length} | SubRhythm: ${state.styleMidiEventsSub?.length ?? 0}\nCompassos no arquivo: ${totalBars}\n\n`;
	info += `${'-'.repeat(40)}\nSEÇÕES\n${'-'.repeat(40)}\n\n`;

	for (const [name, def] of Object.entries(state.styleData.sections || {})) {
		const startTick = barToTick(def.startBar);
		const endTick = barToTick(def.endBar);
		const bars = def.endBar - def.startBar;
		const evCount = state.styleMidiEvents.filter(e => e.tick >= startTick && e.tick < endTick).length;
		const flag = evCount === 0 ? ' vazia' : '';
		info += `${name.padEnd(12)} ${String(def.startBar).padStart(2, '0')}–${String(def.endBar).padStart(2, '0')} Length: ${bars} Notes: ${evCount}${flag}\n`;
	}

	document.getElementById('debug-info').innerText = info;
	document.getElementById('debug-modal').style.display = 'flex';
}
