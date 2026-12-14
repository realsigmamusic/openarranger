// ==================================================================================================
// SECTIONS — pedidos de troca de seção (botões da grade e botões Variação + / −)
// ==================================================================================================
// Aqui mora a regra de "o usuário pediu a seção X": parado, só seleciona; tocando, enfileira
// para o scheduler trocar na fronteira de quantização. Suporta tanto estilos legados (Fill In A..D,
// Break único) quanto estilos estendidos com até 16 viradas contextuais (Fill In AA..DD) e até
// 4 Breaks contextuais (Break A..D).

import { state } from './state.js';
import {
	autoRoute,
	getSectionLetter,
	resolveFillSection,
	resolveFillButtonTarget,
	resolveBreakSection,
} from './style-engine.js';
import { setStatus, updateUI } from './ui.js';
import { vibrate } from './utils.js';

const VARIATIONS = ['A', 'B', 'C', 'D'];

/** Retorna a variação ativa atual ('A'..'D') a partir de currentSection ou returnSection. */
function currentVariation() {
	return getSectionLetter(state.currentSection)
		?? getSectionLetter(state.returnSection)
		?? 'A';
}

/**
 * Pede a seção `clicked` (ex.: "Fill In B", "Fill In AB", "Main C", "Break", "Break B").
 * Faz a resolução contextual automática quando o style possui viradas/breaks específicos.
 */
export function requestSection(clicked) {
	if (!clicked) return;
	const sections = state.styleData?.sections ?? {};

	let resolved = clicked;
	let explicitMainAfterFill = null;

	// 1. Botão genérico "Fill In X" na grade: resolve para Fill In <origem><X> se existir
	const genericFill = clicked.match(/^Fill In ([A-D])$/);
	if (genericFill && state.styleLoaded) {
		const destLetter = genericFill[1];
		const originVar = currentVariation();
		const candidate = resolveFillButtonTarget(destLetter, originVar);
		if (!candidate) return;
		resolved = candidate;
		// Se caiu em fallback de outra letra (ex.: pediu Fill In B, só existia Fill In A), garante ida para Main B
		explicitMainAfterFill = `Main ${destLetter}`;
	}

	// 2. Virada explícita "Fill In XY": destino sempre é Main Y
	const explicitFill = resolved.match(/^Fill In ([A-D])([A-D])$/);
	if (explicitFill) {
		explicitMainAfterFill = `Main ${explicitFill[2]}`;
	}

	// 3. Botão "Break" genérico: resolve para Break <variação atual> se existir, senão "Break"
	if (clicked === 'Break' && state.styleLoaded) {
		const originVar = currentVariation();
		const candidate = resolveBreakSection(originVar);
		if (!candidate) return;
		resolved = candidate;
	}

	if (state.styleLoaded && !sections[resolved]) return; // seção não existe neste style

	if (!state.isPlaying) {
		// Parado: se clicou numa virada contextual (ex.: Fill In AB), seleciona a virada;
		// se clicou em Main/Intro/Ending/Break, seleciona diretamente.
		state.currentSection = resolved;
		state.nextSection = resolved;
		state.targetMain = explicitMainAfterFill;
		state.repeatCurrent = false;
		if (resolved.startsWith('Main ')) state.returnSection = resolved;
		vibrate(10); // seleção simples, ainda parado
		updateUI();
		return;
	}

	if (resolved === state.currentSection) {
		// Pediu a seção ativa → agenda repetição do início
		state.repeatCurrent = true;
		state.targetMain = explicitMainAfterFill;
		vibrate([10, 30, 10]); // pulso duplo: repetição enfileirada
		const btnSelector = genericFill ? `Fill In ${genericFill[1]}` : (clicked === 'Break' ? 'Break' : resolved);
		document.querySelector(`.grid-container .btn[data-section="${btnSelector}"]`)?.classList.add('queued');
	} else {
		state.repeatCurrent = false;
		state.nextSection = resolved;
		state.targetMain = explicitMainAfterFill;
		if (resolved.startsWith('Ending ')) {
			vibrate([25, 50, 25, 50, 25]); // padrão mais forte: vai parar a música
		} else if (resolved.startsWith('Fill In ') || resolved === 'Break' || /^Break [A-D]$/.test(resolved)) {
			vibrate([15, 40, 15]); // transição especial
		} else {
			vibrate(12); // troca normal entre Main/Intro
		}
		updateUI();
	}
}

/**
 * Comando Fill genérico (pensado para o pedal): solta a virada da variação atual
 * e volta para a mesma Main — no Main B, toca Fill In BB (ou o fallback legado
 * Fill In B) e retorna ao Main B. Na tela/teclado isso já se faz tocando o
 * Fill In da letra atual; no pedal, um switch só resolve, sem gastar quatro.
 * Se houver uma troca enfileirada, o Fill a substitui: pisar Fill é "virada
 * agora, ficando onde estou". Durante uma virada, enfileira outra da variação
 * de destino dela.
 */
export function requestFill() {
	if (!state.styleLoaded) { setStatus('Carregue um estilo primeiro!'); return; }
	requestSection(`Fill In ${currentVariation()}`);
}

/** Seletor do botão Fill In da variação atual, para o flash de confirmação. */
export function currentFillButtonSelector() {
	return `.grid-container .btn[data-section="Fill In ${currentVariation()}"]`;
}

/**
 * Variação "de referência" para o próximo passo. Se já há uma troca enfileirada, parte dela:
 * apertar + duas vezes seguidas, ainda em Main A, vai para C (e não para B duas vezes).
 * Break não tem letra — usa a Main de origem (returnSection).
 */
function referenceVariation() {
	if (state.targetMain) {
		const tm = getSectionLetter(state.targetMain);
		if (tm) return tm;
	}
	const queued = state.nextSection !== state.currentSection && state.nextSection !== 'STOP'
		? state.nextSection : null;
	return getSectionLetter(queued)
		?? getSectionLetter(state.currentSection)
		?? getSectionLetter(state.returnSection)
		?? 'A';
}

/**
 * Variação + (step = 1) e Variação − (step = -1): navega A → B → C → D → A (circular),
 * executando a virada contextual (Fill In <origem><destino>) ou fallback.
 * Parado, apenas seleciona a Main de destino.
 * Se o style não tiver a seção de uma variação, pula para a próxima que existir.
 */
export function changeVariation(step) {
	if (!state.styleLoaded) { setStatus('Carregue um estilo primeiro!'); return; }

	const sections = state.styleData?.sections ?? {};
	const n = VARIATIONS.length;
	const fromVar = referenceVariation();
	const from = VARIATIONS.indexOf(fromVar);

	for (let i = 1; i < n; i++) {
		const toVar = VARIATIONS[(((from + step * i) % n) + n) % n];
		const main = `Main ${toVar}`;

		if (!sections[main]) continue; // style sem essa variação

		if (!state.isPlaying) {
			requestSection(main);
			setStatus(`Variação ${toVar}`);
			return;
		}

		const fill = resolveFillSection(fromVar, toVar);
		if (fill) {
			requestSection(fill);
			// Garante que ao fim da virada vá para o Main de destino mesmo em fallback
			state.targetMain = main;
			setStatus(`Variação ${toVar} (${fill})`);
		} else {
			requestSection(main);
			setStatus(`Variação ${toVar}`);
		}
		return;
	}
	setStatus('Este style tem só uma variação.');
}

/**
 * Botão Cancel: o "arrependi" do palco.
 * 1) Transição enfileirada ainda não entrou → cancela a fila, continua na seção atual.
 * 2) Fill/Break/Intro/Ending já tocando → sai no próximo pulso para a Main de destino,
 *    entrando nela no tempo correspondente (emergência não espera meio compasso).
 * 3) Main tocando sem nada enfileirado → não faz nada.
 */
export function cancelTransition() {
	if (!state.isPlaying) { setStatus('Cancel: só funciona com a música tocando.'); return; }

	const current = state.currentSection;
	const isTransitionSection = current.startsWith('Fill In ') || current.startsWith('Intro ') ||
		current.startsWith('Ending ') || current === 'Break' || /^Break [A-D]$/.test(current);

	if (state.cancelExit) { setStatus('Cancel: já saindo da transição.'); return; }

	if (isTransitionSection) {
		// Destino: a Main que a música já estava indo tocar.
		let dest = state.targetMain;
		if (!dest) {
			const auto = autoRoute(current);
			dest = (auto && auto.startsWith('Main ')) ? auto : state.returnSection;
		}
		if (!dest || dest === current) { setStatus('Cancel: nada para cancelar.'); return; }
		state.nextSection = dest;
		state.targetMain = null;
		state.repeatCurrent = false;
		state.cancelExit = true; // scheduler: sair no próximo pulso, ignorando a quantização
		vibrate([20, 40, 20]);
		setStatus(`Cancel: saindo de ${current} para ${dest} no próximo tempo.`);
		updateUI();
		return;
	}

	const queued = (state.nextSection !== current) ? state.nextSection : null;
	if (queued || state.repeatCurrent) {
		const what = state.repeatCurrent ? `repetição de ${current}` : queued;
		state.nextSection = current;
		state.targetMain = null;
		state.repeatCurrent = false;
		state.cancelExit = false;
		vibrate([20, 40, 20]);
		setStatus(`Cancel: ${what} cancelado, continua em ${current}.`);
		updateUI();
		return;
	}

	setStatus('Cancel: nada para cancelar.');
}
