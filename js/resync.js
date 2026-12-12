// ==================================================================================================
// RESYNC — quebra o compasso no meio, sem parar a música e sem mexer no BPM
// ==================================================================================================
// O corte cai sempre na metade do compasso, arredondada para cima até o próximo pulso:
// 4/4 -> 2/4, 2/4 -> 1/4, 3/4 -> 2/4, 6/8 -> 3/8, 12/8 -> 6/8, 9/8 -> 6/8.
// Um único ponto de corte por compasso: apertou antes da metade, corta na metade;
// apertou depois, nada acontece (erro seguro, nunca um 1/4 ou 3/4 acidental).
// Aqui só se decide ONDE o compasso termina (state.resyncCutTick); quem executa o corte é o
// scheduler, tratando-o como um "fim de compasso" (mesmo roteamento de seções, fila e gravação).

import { state } from './state.js';
import { secondsToTicks, pulseTicks, timeSigForTicks } from './style-engine.js';
import { setStatus } from './ui.js';
import { vibrate } from './utils.js';

export function requestResync() {
	if (!state.isPlaying || !state.audioCtx) { setStatus('ReSync: só funciona com a música tocando.'); return; }
	if (state.resyncCutTick !== null) return; // já agendado neste compasso

	// Posição que o músico OUVE agora (o scheduler está ~100 ms à frente do áudio).
	const ctx = state.audioCtx;
	const latency = ctx.outputLatency || ctx.baseLatency || 0;
	const heardTick = secondsToTicks(ctx.currentTime - latency - state.barStartTime);
	if (heardTick < 0) { setStatus('ReSync: já passou da metade do compasso.'); return; } // ainda ouvindo o fim do compasso anterior

	// Metade do compasso, arredondada para cima até o próximo pulso (pulso = beatUnit do style).
	// Em compassos de pulsos ímpares (3/4, 9/8) isso cai no pulso seguinte à metade exata.
	const pulse = pulseTicks();
	const cut = Math.round(Math.ceil((state.barLengthTicks / 2) / pulse) * pulse);

	// Já passou da metade (ou o scheduler já agendou notas além dela, que não dá pra
	// recolher): não corta nada neste compasso, em vez de gerar um compasso torto.
	if (heardTick >= cut || cut >= state.barLengthTicks || cut < state.barTickOffset) {
		setStatus('ReSync: já passou da metade do compasso.');
		return;
	}

	state.resyncCutTick = cut;
	const ts = timeSigForTicks(cut);
	document.getElementById('btn-resync')?.classList.add('pending');
	vibrate([15, 30, 15]);
	setStatus(`ReSync: compasso de ${ts.num}/${ts.den}, o próximo tempo é o 1.`);
}
