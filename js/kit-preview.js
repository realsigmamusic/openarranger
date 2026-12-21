// ==================================================================================================
// KIT PREVIEW — ouvir cada peça do kit sem dar play em nenhuma variação
// ==================================================================================================
// Teclado vertical estilo piano roll (nota alta em cima, como num piano roll):
// tecla com som destacada e nomeada pelo nome da amostra, do jeito que o
// criador do kit escreveu no SFZ; tecla vazia apagada, mostrando os buracos.
// A força do toque é a posição do dedo na tecla: esquerda velocity 0,
// direita velocity 127 — só uma base de dinâmica, sem mostrar número.
// Toque e mouse apenas: o teclado do computador continua sendo dos atalhos
// do app, sem tocar peça nenhuma aqui.
//
// O toque chama playRegion direto — nunca triggerSample, que gravaria o teste
// no .mid se a gravação de performance estivesse ligada. Como playRegion sai
// pelo masterGain do canal, o som passa pelo EQ global: bateu, ouviu o
// problema, corrigiu no EQ, bateu de novo. Volume/tune/choke/loop do SFZ
// valem aqui igual valem tocando (peça em loop para sozinha, sem travar).

import { state } from './state.js';
import { initAudio, playRegion } from './sample-player.js';

const $ = id => document.getElementById(id);

// Faixa mínima mostrada. Kit de usuário pode usar qualquer mapa: se o kit
// carregado tiver nota fora da faixa, ela expande para incluir a nota.
const MIN_NOTE = 27;
const MAX_NOTE = 87;
// Semitons das teclas pretas (dó#=1, ré#=3, fá#=6, sol#=8, lá#=10)
const BLACK_KEYS = new Set([1, 3, 6, 8, 10]);

let role = 'rhythm'; // canal em preview: 'rhythm' ou 'sub'

/** Dados do canal em preview (buffers, regions, nome do kit). */
function channel() {
	return role === 'rhythm'
		? { buffers: state.kitBuffers, regions: state.kitRegions, loaded: state.kitLoaded, kitName: state.kitName }
		: { buffers: state.kitBuffersSub, regions: state.kitRegionsSub, loaded: state.kitLoadedSub, kitName: state.kitNameSub };
}

/**
 * Nome da peça para a tecla: só o nome do arquivo da amostra, sem pasta e
 * sem extensão, preservando exatamente o texto que o criador escreveu.
 * Ex.: "Pop Latin Kit\Perc\Clave Wood.wav" → "Clave Wood".
 */
function sampleName(sample) {
	if (!sample) return '';
	const base = String(sample).replace(/\\/g, '/').split('/').pop();
	return base.replace(/\.[^.]+$/, '') || base;
}

/**
 * Velocity pela posição do toque na largura da tecla: extrema esquerda 0,
 * extrema direita 127, proporcional no meio. Com o dedo ninguém acerta os
 * extremos exatos — é a base da dinâmica, não um valor de precisão.
 */
function velocityFromTouch(event, key) {
	const rect = key.getBoundingClientRect();
	const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
	return Math.round(ratio * 127);
}

/** Redesenha o seletor Rhythm/SubRhythm e o teclado a partir do kit carregado. */
function renderKitPreview() {
	const { buffers, regions, loaded, kitName } = channel();

	document.querySelectorAll('[data-kit-preview-role]').forEach(btn => {
		const active = btn.dataset.kitPreviewRole === role;
		btn.classList.toggle('active', active);
		btn.setAttribute('aria-pressed', String(active));
	});
	$('kit-preview-kit-name').textContent = loaded ? kitName : 'Nenhum kit carregado neste canal';

	const notes = [...Object.keys(buffers), ...Object.keys(regions)]
		.map(Number)
		.filter(Number.isInteger);
	const low = Math.min(MIN_NOTE, ...notes);
	const high = Math.max(MAX_NOTE, ...notes);

	const keys = $('kit-preview-keys');
	keys.replaceChildren();
	for (let note = high; note >= low; note--) {
		const hasSound = loaded && Boolean(buffers[note]);
		const name = hasSound ? sampleName(regions[note]?.sample) : '';

		const key = document.createElement('button');
		key.type = 'button';
		key.className = 'kit-preview-key'
			+ (BLACK_KEYS.has(note % 12) ? ' is-black' : ' is-white')
			+ (hasSound ? ' has-sound' : ' is-empty');
		key.dataset.note = note;
		key.tabIndex = -1; // sem teclado do computador: ele é dos atalhos do app
		key.title = name ? `${note} — ${name}` : `${note} — sem som`;
		key.setAttribute('aria-label', key.title);

		const number = document.createElement('span');
		number.className = 'kit-preview-note';
		number.textContent = note;
		const label = document.createElement('span');
		label.className = 'kit-preview-name';
		label.textContent = name;
		key.append(number, label);

		if (hasSound) {
			const currentRole = role;
			key.addEventListener('click', e => {
				key.blur(); // foco não fica na tecla: Espaço/Enter são dos atalhos
				initAudio();
				playRegion(currentRole, note, velocityFromTouch(e, key), state.audioCtx.currentTime);
			});
		} else {
			key.setAttribute('aria-disabled', 'true');
		}
		keys.appendChild(key);
	}
}

export function openKitPreview() {
	initAudio();
	renderKitPreview();
	$('kit-preview-modal').style.display = 'flex';
	// Abre centrado no chimbal aberto (46): bumbo, caixa e chimbais — o
	// coração do kit — já nascem na tela, sem rolar desde o topo.
	$('kit-preview-keys')
		.querySelector('[data-note="46"]')
		?.scrollIntoView({ block: 'center' });
}

export function closeKitPreview() {
	$('kit-preview-modal').style.display = 'none';
	// Tira o foco de qualquer tecla: assim Espaço/Enter voltam a ser só comandos.
	document.activeElement?.blur?.();
}

/** Liga o botão Kit Preview, o fechar e o seletor Rhythm/SubRhythm. */
export function wireKitPreview() {
	$('btn-kit-preview').addEventListener('click', openKitPreview);
	$('close-kit-preview').addEventListener('click', closeKitPreview);
	$('kit-preview-modal').addEventListener('click', e => {
		if (e.target.id === 'kit-preview-modal') closeKitPreview(); // toque fora da caixa fecha
	});
	document.querySelectorAll('[data-kit-preview-role]').forEach(btn => {
		btn.addEventListener('click', () => {
			if (btn.dataset.kitPreviewRole === role) return;
			role = btn.dataset.kitPreviewRole;
			// Mantém a posição da rolagem: comparar a mesma peça nos dois
			// canais não pode obrigar a caçar a tecla de novo.
			const keys = $('kit-preview-keys');
			const scrollTop = keys.scrollTop;
			renderKitPreview();
			keys.scrollTop = scrollTop;
		});
	});
}
