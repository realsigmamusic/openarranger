// ==================================================================================================
// SECTIONS — pedidos de troca de seção (botões da grade e botões Variação + / −)
// ==================================================================================================
// Aqui mora a regra de "o usuário pediu a seção X": parado, só seleciona; tocando, enfileira
// para o scheduler trocar na fronteira de quantização. Os botões da grade e os botões de
// variação usam o mesmo caminho, então se comportam igual (vibração, fila, repetição).

import { state } from './state.js';
import { setStatus, updateUI } from './ui.js';
import { vibrate } from './utils.js';

const VARIATIONS = ['A', 'B', 'C', 'D'];

/** Pede a seção `clicked` (ex.: "Fill In B"). Mesmo comportamento de tocar no botão da grade. */
export function requestSection(clicked) {
	if (!clicked) return;
	if (state.styleLoaded && !state.styleData?.sections?.[clicked]) return; // seção não existe neste style

	if (!state.isPlaying) {
		state.currentSection = clicked;
		state.nextSection = clicked;
		state.repeatCurrent = false;
		if (clicked.startsWith('Main ')) state.returnSection = clicked;
		vibrate(10); // seleção simples, ainda parado
		updateUI();
		return;
	}

	if (clicked === state.currentSection) {
		// Pediu a seção ativa → agenda repetição do início
		state.repeatCurrent = true;
		vibrate([10, 30, 10]); // pulso duplo: repetição enfileirada
		// feedback visual: pisca o botão como queued
		document.querySelector(`.grid-container .btn[data-section="${clicked}"]`)?.classList.add('queued');
	} else {
		state.repeatCurrent = false;
		state.nextSection = clicked;
		if (clicked.startsWith('Ending ')) {
			vibrate([25, 50, 25, 50, 25]); // padrão mais forte: vai parar a música
		} else if (clicked.startsWith('Fill In ') || clicked === 'Break') {
			vibrate([15, 40, 15]); // transição especial
		} else {
			vibrate(12); // troca normal entre Main/Intro
		}
		updateUI();
	}
}

function letterOf(section) {
	return section?.match(/ ([A-D])$/)?.[1] ?? null;
}

/**
 * Variação "de referência" para o próximo passo. Se já há uma troca enfileirada, parte dela:
 * apertar + duas vezes seguidas, ainda em Main A, vai para C (e não para B duas vezes).
 * Break não tem letra — usa a Main de origem (returnSection).
 */
function referenceVariation() {
	const queued = state.nextSection !== state.currentSection && state.nextSection !== 'STOP'
		? state.nextSection : null;
	return letterOf(queued) ?? letterOf(state.currentSection) ?? letterOf(state.returnSection) ?? 'A';
}

/**
 * Variação + (step = 1) e Variação − (step = -1): navega A → B → C → D → A (circular),
 * executando a virada (Fill In) da variação de destino. Parado, só seleciona a Main de destino.
 * Se o style não tiver a seção de uma variação, pula para a próxima que existir.
 */
export function changeVariation(step) {
	if (!state.styleLoaded) { setStatus('Carregue um estilo primeiro!'); return; }

	const sections = state.styleData?.sections ?? {};
	const n = VARIATIONS.length;
	const from = VARIATIONS.indexOf(referenceVariation());

	for (let i = 1; i < n; i++) {
		const letter = VARIATIONS[(((from + step * i) % n) + n) % n];
		const main = `Main ${letter}`;
		const fill = `Fill In ${letter}`;

		if (!sections[main]) continue; // style sem essa variação
		const target = state.isPlaying && sections[fill] ? fill : main; // sem virada: vai direto na Main

		requestSection(target);
		setStatus(`Variação ${letter}`);
		return;
	}
	setStatus('Este style tem só uma variação.');
}
