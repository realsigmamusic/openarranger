// ==================================================================================================
// CONTROLS — comandos externos: teclado do computador e pedal MIDI
// ==================================================================================================
// A ideia: existe UM registro de comandos do app (Start/Stop, Fill In A, ReSync...). A tela, o
// teclado e — quando houver um pedal para testar — o MIDI chamam os mesmos comandos, que por sua
// vez chamam exatamente as mesmas funções que os botões da grade já chamavam. Nada de lógica
// duplicada: comandar pelo teclado é idêntico a tocar no botão, com a mesma quantização.
//
// Cada comando guarda suas associações por fonte: { key: {...}, midi: {...} }. O teclado é
// ouvido aqui; o pedal é ouvido no midi-controls.js, que entrega cada pisada para
// handleMidiBinding() — aprender e disparar passam pelo mesmo fluxo (beginLearn/completeLearn).
//
// As associações ficam salvas no IndexedDB (mesma persistência de kits/styles): sem login,
// sem nuvem, como manda a filosofia do projeto.

import { state } from './state.js';
import { dbLoad, dbSave } from './persistence.js';
import { setStatus } from './ui.js';
import { togglePlay } from './sample-player.js';
import { requestSection, changeVariation, cancelTransition, requestFill, currentFillButtonSelector } from './sections.js';
import { requestResync } from './resync.js';
import { processTap } from './tap-tempo.js';
import { requestBpmChange, toggleRecording, toggleRecordingPlayback } from './recorder.js';
import { applyStyle } from './style-loader.js';

const BINDINGS_KEY = 'controls:bindings:v1';

// --------------------------------------------------------------------------------------------------
// Registro de comandos
// --------------------------------------------------------------------------------------------------
// id: identificador estável (é o que fica salvo — não renomear depois de publicado).
// flash: seletor do botão da tela que pisca quando o comando vem de fora, para o músico
//        confirmar sem olhar duas vezes.
// allowRepeat: segurar a tecla repete o comando (só faz sentido para BPM +/-).

/** Volta ao BPM original do style ativo (desfaz Tap Tempo e ajustes +/-). */
export function resetBpm() {
	const style = state.styles[state.activeStyleIndex];
	if (!style) { setStatus('Nenhum style carregado.'); return; }
	requestBpmChange(style.bpm);
	setStatus(`BPM de volta ao do style: ${style.bpm}.`);
}

function bpmStep(delta) {
	const base = (state.isRecording && state.isPlaying) ? (state.pendingBpm ?? state.bpm) : state.bpm;
	requestBpmChange(base + delta);
}

function sectionCommand(section) {
	return {
		id: `section:${section}`,
		label: section,
		group: 'Seções',
		flash: `.grid-container .btn[data-section="${section}"]`,
		run: () => requestSection(section),
	};
}

/** Style anterior/próximo da biblioteca (comando de pedal, área Parado). Dá a volta nas pontas. */
function stepStyle(delta) {
	const n = state.styles.length;
	if (!n) { setStatus('Nenhum style na biblioteca.'); return; }
	const idx = ((state.activeStyleIndex + delta) % n + n) % n;
	applyStyle(idx);
	const sel = document.getElementById('style-select');
	if (sel) sel.value = idx;
	setStatus(`Style: ${state.styles[idx].name}`);
}

export const COMMANDS = [
	{ id: 'transport:toggle', label: 'Start / Stop', group: 'Transporte', flash: '#btn-play', run: togglePlay },
	{ id: 'transport:tap', label: 'Tap Tempo', group: 'Transporte', flash: '#beat-indicator', run: processTap },
	{ id: 'bpm:plus', label: 'BPM +', group: 'Transporte', flash: '#bpm-plus', allowRepeat: true, run: () => bpmStep(1) },
	{ id: 'bpm:minus', label: 'BPM −', group: 'Transporte', flash: '#bpm-minus', allowRepeat: true, run: () => bpmStep(-1) },
	{ id: 'bpm:reset', label: 'BPM do style (↺)', group: 'Transporte', flash: '#bpm-reset', run: resetBpm },
	{ id: 'variation:minus', label: 'Variação −', group: 'Variações', flash: '#btn-var-minus', run: () => changeVariation(-1) },
	{ id: 'variation:plus', label: 'Variação +', group: 'Variações', flash: '#btn-var-plus', run: () => changeVariation(1) },
	{ id: 'resync', label: 'ReSync', group: 'Variações', flash: '#btn-resync', run: requestResync },
	{ id: 'cancel', label: 'Cancel', group: 'Variações', flash: '#btn-cancel', run: cancelTransition },
	// Fill genérico: virada da variação atual voltando para a mesma Main.
	// Sem tecla padrão de propósito — na tela/teclado toca-se o Fill In da letra;
	// o comando existe para o pedal gastar um switch só com virada.
	{ id: 'fill', label: 'Fill (variação atual)', group: 'Variações', flash: currentFillButtonSelector, run: requestFill },
	...['Intro A', 'Intro B', 'Intro C'].map(sectionCommand),
	...['Fill In A', 'Fill In B', 'Fill In C', 'Fill In D'].map(sectionCommand),
	...['Main A', 'Main B', 'Main C', 'Main D'].map(sectionCommand),
	...['Ending A', 'Ending B', 'Ending C'].map(sectionCommand),
	sectionCommand('Break'),
	{ id: 'style:prev', label: 'Style anterior', group: 'Biblioteca', flash: '#style-select', run: () => stepStyle(-1) },
	{ id: 'style:next', label: 'Próximo style', group: 'Biblioteca', flash: '#style-select', run: () => stepStyle(1) },
	{ id: 'record:toggle', label: 'Gravar / parar e exportar', group: 'Gravação', flash: '#btn-record', run: toggleRecording },
	{ id: 'record:play', label: 'Tocar última gravação', group: 'Gravação', flash: '#btn-play-recording', run: toggleRecordingPlayback },
];

const COMMAND_BY_ID = new Map(COMMANDS.map(c => [c.id, c]));

// Mapa padrão: funciona de imediato para quem não quer configurar nada. Tudo pode ser
// remapeado ou limpo na tela de Controles. A tecla é identificada pela POSIÇÃO física
// (KeyboardEvent.code), então o mapa não quebra entre teclado ABNT e americano.
// Mapa pensado para a ergonomia de um teclado de notebook: mão esquerda nas fileiras
// QWE (Endings), ASD (Intros) e ZXCV (Fills), Break no B ao lado; mão direita nas setas
// (variação e BPM), Tap e ReSync nas pontuações da direita, Espaço para Start/Stop.
// As Mains ficam sem tecla padrão de propósito: navega-se entre elas pelas setas de variação.
//
// Tap (;) e ReSync (/) casam pelo CARACTERE (matchKey), não pela posição: no ABNT2 o ";"
// fica à direita do ponto e o "/" ao lado do Shift direito, enquanto no teclado americano
// o ";" fica à direita do L e o "/" à direita do ponto. Pelo caractere, os dois layouts
// funcionam com a tecla que está escrita no teclado da pessoa.
const DEFAULT_KEY_BINDINGS = {
	'transport:toggle': { code: 'Space', label: 'Espaço' },
	'transport:tap': { code: 'Semicolon', label: ';', matchKey: ';' },
	'bpm:plus': { code: 'ArrowUp', label: '↑' },
	'bpm:minus': { code: 'ArrowDown', label: '↓' },
	'variation:minus': { code: 'ArrowLeft', label: '←' },
	'variation:plus': { code: 'ArrowRight', label: '→' },
	'resync': { code: 'Slash', label: '/', matchKey: '/' },
	'section:Intro A': { code: 'KeyA', label: 'A' },
	'section:Intro B': { code: 'KeyS', label: 'S' },
	'section:Intro C': { code: 'KeyD', label: 'D' },
	'section:Ending A': { code: 'KeyQ', label: 'Q' },
	'section:Ending B': { code: 'KeyW', label: 'W' },
	'section:Ending C': { code: 'KeyE', label: 'E' },
	'section:Fill In A': { code: 'KeyZ', label: 'Z' },
	'section:Fill In B': { code: 'KeyX', label: 'X' },
	'section:Fill In C': { code: 'KeyC', label: 'C' },
	'section:Fill In D': { code: 'KeyV', label: 'V' },
	'section:Break': { code: 'KeyB', label: 'B' },
	'cancel': { code: 'KeyN', label: 'N' },
};

// Teclas que não podem virar associação: Esc cancela o aprendizado, e modificadores
// sozinhos não são um comando (combinações com Ctrl/Meta/Alt ficam fora: brigam com
// atalhos do navegador e do sistema).
const RESERVED_CODES = new Set([
	'Escape',
	'ShiftLeft', 'ShiftRight',
	'ControlLeft', 'ControlRight',
	'AltLeft', 'AltRight',
	'MetaLeft', 'MetaRight',
	'CapsLock', 'ContextMenu',
]);

// --------------------------------------------------------------------------------------------------
// Estado das associações
// --------------------------------------------------------------------------------------------------
// bindings: { [commandId]: { key, midi: { playing, stopped } } } — pedal contextual:
// o mesmo switch pode comandar uma função tocando e outra parado.

let bindings = defaultBindings(); // initControls substitui pelas salvas; padrão evita corrida na abertura
let learning = null; // { commandId, source, pendingConflict: {binding, fromId}|null }

function defaultBindings() {
	const result = {};
	for (const cmd of COMMANDS) {
		result[cmd.id] = { key: DEFAULT_KEY_BINDINGS[cmd.id] ?? null, midi: { playing: null, stopped: null } };
	}
	return result;
}

function emptyBindings() {
	const result = {};
	for (const cmd of COMMANDS) result[cmd.id] = { key: null, midi: { playing: null, stopped: null } };
	return result;
}

/** Aceita só o formato esperado; qualquer lixo salvo vira "sem associação" em vez de quebrar o app. */
function sanitizeBindings(saved) {
	const result = emptyBindings();
	if (!saved || typeof saved !== 'object') return result;
	for (const cmd of COMMANDS) {
		const entry = saved[cmd.id];
		if (!entry || typeof entry !== 'object') {
			// Comando novo (ex.: Cancel) em associações salvas antigas: entra com o padrão.
			result[cmd.id].key = DEFAULT_KEY_BINDINGS[cmd.id] ?? null;
			continue;
		}
		const key = entry.key;
		if (key && typeof key.code === 'string' && typeof key.label === 'string') {
			result[cmd.id].key = { code: key.code, label: key.label };
			if (typeof key.matchKey === 'string') result[cmd.id].key.matchKey = key.matchKey;
		}
		const validMidi = m => (m && ['pc', 'cc', 'note'].includes(m.kind)
			&& Number.isInteger(m.channel) && m.channel >= 0 && m.channel <= 15
			&& Number.isInteger(m.number) && m.number >= 0 && m.number <= 127
			&& typeof m.label === 'string')
			? { kind: m.kind, channel: m.channel, number: m.number, label: m.label } : null;
		const midi = entry.midi;
		if (midi && (midi.playing !== undefined || midi.stopped !== undefined)) {
			result[cmd.id].midi = { playing: validMidi(midi.playing), stopped: validMidi(midi.stopped) };
		} else {
			// Migração: mapeamento antigo (um switch só) vale para os dois estados.
			const migrated = validMidi(midi);
			result[cmd.id].midi = { playing: migrated, stopped: migrated };
		}
	}
	return result;
}

async function saveBindings() {
	await dbSave(BINDINGS_KEY, bindings);
}

// --------------------------------------------------------------------------------------------------
// Despacho de comandos (a porta única: tela, teclado e futuro pedal passam por aqui)
// --------------------------------------------------------------------------------------------------

function flashButton(selector) {
	if (typeof selector === 'function') selector = selector();
	if (!selector) return;
	const el = document.querySelector(selector);
	if (!el) return;
	el.classList.remove('control-flash');
	// Reinicia a animação mesmo se o mesmo comando vier duas vezes seguidas.
	void el.offsetWidth;
	el.classList.add('control-flash');
	setTimeout(() => el.classList.remove('control-flash'), 220);
}

/** Executa um comando pelo id. Retorna false se o id não existir. */
export function dispatchCommand(commandId) {
	const cmd = COMMAND_BY_ID.get(commandId);
	if (!cmd) return false;
	flashButton(cmd.flash);
	cmd.run();
	return true;
}

/** Duas associações de tecla são "a mesma tecla"? Pontuação com matchKey casa pelo caractere. */
function sameKeyBinding(a, b) {
	if (!a || !b) return false;
	if (a.matchKey || b.matchKey) {
		const charA = a.matchKey ?? a.keyChar;
		const charB = b.matchKey ?? b.keyChar;
		return !!charA && charA === charB;
	}
	return a.code === b.code;
}

/** Duas associações de pedal são "o mesmo switch"? Mesmo tipo, canal e número. */
function sameMidiBinding(a, b) {
	return !!a && !!b && a.kind === b.kind && a.channel === b.channel && a.number === b.number;
}

function sameBinding(source, a, b) {
	return source === 'midi' ? sameMidiBinding(a, b) : sameKeyBinding(a, b);
}

/** Acha qual comando está associado a uma entrada (tecla ou switch do pedal). Null se nenhum. */
function findCommandByBinding(source, binding, context = null) {
	if (!binding) return null;
	for (const cmd of COMMANDS) {
		const current = source === 'midi'
			? bindings?.[cmd.id]?.midi?.[context]
			: bindings?.[cmd.id]?.[source];
		if (current && sameBinding(source, current, binding)) return cmd.id;
	}
	return null;
}

/**
 * Porta de entrada do pedal (midi-controls.js chama a cada pisada):
 * aprendendo, a pisada vira a associação; senão, dispara o comando do switch.
 */
export function handleMidiBinding(binding) {
	if (learning?.source === 'midi') {
		completeLearn('midi', binding);
		return;
	}
	if (isControlsOpen()) return; // configurando: pisada não toca música sem querer
	const context = state.isPlaying ? 'playing' : 'stopped';
	const commandId = findCommandByBinding('midi', binding, context);
	if (commandId) dispatchCommand(commandId);
}

// --------------------------------------------------------------------------------------------------
// Modo aprender
// --------------------------------------------------------------------------------------------------

/** Entra no modo leitura para o comando dado. source: 'key' hoje, 'midi' quando o pedal existir. */
export function beginLearn(commandId, source = 'key', context = 'playing') {
	if (!COMMAND_BY_ID.has(commandId)) return;
	learning = { commandId, source, context, pendingConflict: null };
	renderControls();
}

export function cancelLearn() {
	learning = null;
	renderControls();
}

/**
 * Completa o aprendizado com a entrada capturada (tecla hoje, mensagem MIDI amanhã).
 * Se a entrada já pertencer a outro comando, nada é roubado em silêncio: a primeira
 * chamada só avisa o conflito; chamar de novo com a mesma entrada confirma a troca.
 * Retorna 'saved' | 'conflict' | 'ignored'.
 */
export function completeLearn(source, binding) {
	if (!learning || learning.source !== source || !binding || !bindings?.[learning.commandId]) return 'ignored';
	const { commandId, context } = learning;

	const ownerId = findCommandByBinding(source, binding, context);
	if (ownerId && ownerId !== commandId) {
		const pending = learning.pendingConflict;
		const sameAsPending = pending
			&& pending.fromId === ownerId
			&& sameBinding(source, pending.binding, binding);
		if (!sameAsPending) {
			learning.pendingConflict = { binding, fromId: ownerId };
			renderControls();
			return 'conflict';
		}
		source === 'midi' ? bindings[ownerId].midi[context] = null : bindings[ownerId][source] = null; // troca confirmada
	}

	if (source === 'midi') bindings[commandId].midi[context] = binding;
	else bindings[commandId][source] = binding;
	learning = null;
	saveBindings();
	renderControls();
	if (source === 'midi') {
		setStatus(`Pedal (${context === 'playing' ? 'tocando' : 'parado'}): ${binding.label} agora comanda “${COMMAND_BY_ID.get(commandId).label}”.`);
	}
	return 'saved';
}

// --------------------------------------------------------------------------------------------------
// Teclado
// --------------------------------------------------------------------------------------------------

const CODE_LABELS = {
	Space: 'Espaço',
	ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓',
	Enter: 'Enter', NumpadEnter: 'Enter (num)',
	Backspace: 'Backspace', Delete: 'Delete', Insert: 'Insert',
	Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn',
	Tab: 'Tab',
	Equal: '+', Minus: '−',
	Semicolon: ';', Slash: '/', Comma: ',', Period: '.',
};

function keyLabel(e) {
	if (CODE_LABELS[e.code]) return CODE_LABELS[e.code];
	if (e.code.startsWith('Key')) return e.code.slice(3);
	if (e.code.startsWith('Digit')) return e.code.slice(5);
	if (e.code.startsWith('Numpad')) return `${e.code.slice(6)} (num)`;
	return e.key && e.key.length === 1 ? e.key.toUpperCase() : e.code;
}

function isTypingTarget(target) {
	if (!target || typeof target !== 'object') return false;
	const tag = target.tagName;
	return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || target.isContentEditable === true;
}

function isControlsOpen() {
	return document.getElementById('controls-modal')?.style.display === 'flex';
}

function onKeyDown(e) {
	// Modo leitura: a próxima tecla válida vira a associação (Esc cancela).
	if (learning?.source === 'key') {
		if (e.code === 'Escape') {
			e.preventDefault();
			cancelLearn();
			return;
		}
		if (RESERVED_CODES.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return; // continua esperando
		e.preventDefault();
		completeLearn('key', { code: e.code, label: keyLabel(e), keyChar: e.key });
		return;
	}

	// Com a tela de Controles aberta (sem estar aprendendo), o teclado não comanda o app;
	// Esc só fecha a tela. Evita tocar música sem querer enquanto configura.
	if (isControlsOpen()) {
		if (e.code === 'Escape') {
			e.preventDefault();
			closeControls();
		}
		return;
	}

	// Digitando no campo de BPM ou usando um select: as teclas são do campo, não do app.
	if (isTypingTarget(e.target)) return;
	if (e.ctrlKey || e.metaKey || e.altKey) return; // atalhos do navegador/sistema ficam em paz

	const commandId = findCommandByBinding('key', { code: e.code, keyChar: e.key });
	if (!commandId) return;

	// Tecla associada: o app assume. Isso também impede o Espaço de rolar a página ou
	// "clicar" no botão que ficou focado depois de um toque/clique.
	e.preventDefault();
	const cmd = COMMAND_BY_ID.get(commandId);
	if (e.repeat && !cmd.allowRepeat) return; // segurar a tecla não dispara Fill em loop
	dispatchCommand(commandId);
}

// --------------------------------------------------------------------------------------------------
// Tela de Controles
// --------------------------------------------------------------------------------------------------

const $ = id => document.getElementById(id);

function setControlsMessage(msg) {
	const el = $('controls-message');
	if (el) el.textContent = msg;
}

function buildRow(cmd) {
	const row = document.createElement('div');
	row.className = 'controls-row';

	const name = document.createElement('span');
	name.className = 'controls-name';
	name.textContent = cmd.label;
	row.appendChild(name);

	const key = bindings[cmd.id]?.key;
	const badge = document.createElement('span');
	badge.className = 'controls-badge' + (key ? '' : ' controls-badge-empty');
	badge.textContent = key ? key.label : '—';
	row.appendChild(badge);

	const isLearningThis = learning?.commandId === cmd.id && learning?.source === 'key';
	const learnBtn = document.createElement('button');
	learnBtn.type = 'button';
	learnBtn.className = 'controls-btn' + (isLearningThis ? ' controls-btn-learning' : '');
	learnBtn.textContent = isLearningThis ? 'Pressione uma tecla…' : 'Learn';
	learnBtn.addEventListener('click', () => {
		if (isLearningThis) cancelLearn();
		else beginLearn(cmd.id, 'key');
	});
	row.appendChild(learnBtn);

	const clearBtn = document.createElement('button');
	clearBtn.type = 'button';
	clearBtn.className = 'controls-btn controls-btn-clear';
	clearBtn.textContent = '×';
	clearBtn.title = `Limpar tecla de ${cmd.label}`;
	clearBtn.disabled = !key;
	clearBtn.addEventListener('click', () => {
		bindings[cmd.id].key = null;
		if (learning?.commandId === cmd.id && learning?.source === 'key') learning = null;
		saveBindings();
		renderControls();
	});
	row.appendChild(clearBtn);

	for (const [context, contextLabel] of [['playing', 'Tocando'], ['stopped', 'Parado']]) {
		const midi = bindings[cmd.id]?.midi?.[context];
		const area = document.createElement('span');
		area.className = 'controls-pedal-area';
		const areaLabel = document.createElement('span');
		areaLabel.className = 'controls-pedal-label';
		areaLabel.textContent = contextLabel;
		area.appendChild(areaLabel);

		const midiBadge = document.createElement('span');
		midiBadge.className = 'controls-badge controls-badge-midi' + (midi ? '' : ' controls-badge-empty');
		midiBadge.textContent = midi ? midi.label : '—';
		midiBadge.title = `Switch do pedal (${contextLabel.toLowerCase()})`;
		area.appendChild(midiBadge);

		const isLearningMidi = learning?.commandId === cmd.id && learning?.source === 'midi' && learning?.context === context;
		const midiLearnBtn = document.createElement('button');
		midiLearnBtn.type = 'button';
		midiLearnBtn.className = 'controls-btn' + (isLearningMidi ? ' controls-btn-learning' : '');
		midiLearnBtn.textContent = isLearningMidi ? 'Pise no switch…' : 'Pedal';
		midiLearnBtn.addEventListener('click', () => {
			if (isLearningMidi) cancelLearn();
			else beginLearn(cmd.id, 'midi', context);
		});
		area.appendChild(midiLearnBtn);

		const midiClearBtn = document.createElement('button');
		midiClearBtn.type = 'button';
		midiClearBtn.className = 'controls-btn controls-btn-clear';
		midiClearBtn.textContent = '×';
		midiClearBtn.title = `Limpar pedal (${contextLabel.toLowerCase()}) de ${cmd.label}`;
		midiClearBtn.disabled = !midi;
		midiClearBtn.addEventListener('click', () => {
			bindings[cmd.id].midi[context] = null;
			if (learning?.commandId === cmd.id && learning?.source === 'midi' && learning?.context === context) learning = null;
			saveBindings();
			renderControls();
		});
		area.appendChild(midiClearBtn);
		row.appendChild(area);
		if (isLearningMidi) row.classList.add('controls-row-learning');
	}

	if (isLearningThis) row.classList.add('controls-row-learning');
	return row;
}

/** Redesenha a lista de funções e a mensagem de orientação/conflito. */
export function renderControls() {
	const list = $('controls-list');
	if (!list) return;
	list.replaceChildren();

	let lastGroup = null;
	for (const cmd of COMMANDS) {
		if (cmd.group !== lastGroup) {
			lastGroup = cmd.group;
			const title = document.createElement('h3');
			title.className = 'library-title';
			title.textContent = lastGroup;
			list.appendChild(title);
		}
		list.appendChild(buildRow(cmd));
	}

	if (learning?.pendingConflict) {
		const from = COMMAND_BY_ID.get(learning.pendingConflict.fromId);
		const target = COMMAND_BY_ID.get(learning.commandId);
		const what = learning.source === 'midi'
			? `O switch ${learning.pendingConflict.binding.label}`
			: `A tecla ${learning.pendingConflict.binding.label}`;
		const again = learning.source === 'midi' ? 'Pise de novo' : 'Pressione de novo';
		setControlsMessage(
			`${what} já é de “${from.label}”. ` +
			`${again} para passar para “${target.label}”, ou toque em Pedal/Learn de novo para cancelar.`
		);
	} else if (learning) {
		const target = COMMAND_BY_ID.get(learning.commandId);
		setControlsMessage(learning.source === 'midi'
			? `Pise no switch do pedal para “${target.label}” (${learning.context === 'playing' ? 'tocando' : 'parado'}).`
			: `Pressione a tecla para “${target.label}” — Esc cancela.`);
	} else {
		setControlsMessage('Learn associa uma tecla. Pedal associa um switch em cada estado: Tocando e Parado podem ser funções diferentes no mesmo botão.');
	}
}

export function openControls() {
	learning = null;
	renderControls();
	$('controls-modal').style.display = 'flex';
}

export function closeControls() {
	learning = null;
	$('controls-modal').style.display = 'none';
	// Tira o foco de qualquer botão da janela: assim Espaço/Enter voltam a ser só comandos.
	document.activeElement?.blur?.();
}

/** Botões destrutivos em duas etapas (mesmo padrão da Biblioteca): primeiro arma, depois confirma. */
function armableButton(id, armedText, action) {
	const btn = $(id);
	if (!btn) return;
	const originalText = btn.textContent;
	let timer = null;
	btn.addEventListener('click', () => {
		if (!btn.classList.contains('armed')) {
			btn.classList.add('armed');
			btn.textContent = armedText;
			timer = setTimeout(() => {
				btn.classList.remove('armed');
				btn.textContent = originalText;
			}, 3000);
			return;
		}
		clearTimeout(timer);
		btn.classList.remove('armed');
		btn.textContent = originalText;
		action();
	});
}

// --------------------------------------------------------------------------------------------------
// Inicialização
// --------------------------------------------------------------------------------------------------

/** Carrega as associações salvas (ou os padrões, na primeira vez) e liga o teclado. */
export async function initControls() {
	const saved = await dbLoad(BINDINGS_KEY);
	bindings = saved ? sanitizeBindings(saved) : defaultBindings();

	window.addEventListener('keydown', onKeyDown, true);

	$('close-controls')?.addEventListener('click', closeControls);
	$('controls-modal')?.addEventListener('click', e => {
		if (e.target.id === 'controls-modal') closeControls(); // toque fora da caixa fecha
	});
	armableButton('controls-restore', 'Confirmar padrões?', () => {
		// Restaurar padrões é das teclas; as associações do pedal são do músico e ficam.
		const restored = defaultBindings();
		for (const cmd of COMMANDS) restored[cmd.id].midi = bindings[cmd.id]?.midi ?? { playing: null, stopped: null };
		bindings = restored;
		learning = null;
		saveBindings();
		renderControls();
		setStatus('Teclas restauradas para o padrão (pedal mantido).');
	});
	armableButton('controls-clear-all', 'Confirmar limpar tudo?', () => {
		bindings = emptyBindings();
		learning = null;
		saveBindings();
		renderControls();
		setStatus('Todas as teclas e switches foram limpos.');
	});
}
