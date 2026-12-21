// ==================================================================================================
// MIDI-CONTROLS — pedal MIDI (Bluetooth ou USB) comandando o app
// ==================================================================================================
// Dois caminhos chegam ao mesmo lugar:
//   USB  — Web MIDI (navigator.requestMIDIAccess). No Chrome do Android ele só enxerga
//          aparelho plugado (USB/OTG): Bluetooth MIDI pareado pelo sistema NÃO aparece.
//   Bluetooth — Web Bluetooth direto no serviço BLE-MIDI padrão do pedal (ex.: o
//          M-VAVE Chocolate, que se anuncia como "FootCtrl"). É o caminho do celular.
// Este módulo só traduz a pisada numa "associação" { kind, channel, number, label } e entrega
// para o controls.js, que decide: se estiver aprendendo, vira a associação da função; senão,
// dispara o comando associado. O músico não precisa saber o que é CC ou Program Change.
//
// Aceitamos os três tipos de mensagem que pedais mandam:
//   Program Change (0xC0), Control Change (0xB0, valor > 0) e Note On (0x90, velocity > 0).
// Soltar o switch (Note Off, CC zerado) não dispara nada: pisada é um comando, não dois.

import { handleMidiBinding } from './controls.js';
import { setStatus } from './ui.js';

let midiAccess = null;

/**
 * Traduz os bytes de uma mensagem MIDI na associação correspondente.
 * Retorna null para mensagens que não são pisada (soltar switch, clock, etc.).
 */
export function parseMidiMessage(data) {
	if (!data || data.length < 2) return null;
	const type = data[0] & 0xf0;
	const channel = data[0] & 0x0f;
	const number = data[1];
	const value = data[2] ?? 0;

	let kind = null;
	if (type === 0xc0) kind = 'pc';
	else if (type === 0xb0 && value > 0) kind = 'cc';
	else if (type === 0x90 && value > 0) kind = 'note';
	if (!kind) return null;

	const kindLabel = { pc: 'PC', cc: 'CC', note: 'Nota' }[kind];
	const label = channel === 0
		? `${kindLabel} ${number}`
		: `${kindLabel} ${number} · canal ${channel + 1}`;
	return { kind, channel, number, label };
}

function onMidiMessage(event) {
	const binding = parseMidiMessage(event.data);
	if (binding) handleMidiBinding(binding);
}

// ==================================================================================================
// Bluetooth (BLE-MIDI via Web Bluetooth)
// ==================================================================================================
// UUIDs padrão do BLE-MIDI (MIDI Association): serviço + característica de dados.
const BLE_MIDI_SERVICE = '03b80e5a-ede8-4b33-a751-6ce34ec4c700';
const BLE_MIDI_CHARACTERISTIC = '7772e5db-3868-4112-a1a9-f2669d106bf3';

let bleDevice = null;

/** Há um pedal conectado agora (Bluetooth ou USB)? Usado para avisar antes de recarregar o app. */
export function isPedalConnected() {
	if (bleDevice?.gatt?.connected) return true;
	if (midiAccess) {
		for (const input of midiAccess.inputs.values()) {
			if (input.state === 'connected') return true;
		}
	}
	return false;
}

/**
 * Extrai as mensagens MIDI de um pacote BLE-MIDI.
 * Formato: [header][timestamp][status][dados...] e cada mensagem seguinte no mesmo
 * pacote traz seu próprio timestamp antes do status (ou dos dados, em running status).
 * Retorna uma lista de arrays de bytes, um por mensagem — pronta para parseMidiMessage.
 * SysEx é ignorado: pedal de chão não manda, e ele quebraria a leitura do pacote.
 */
export function parseBleMidiPacket(bytes) {
	const messages = [];
	if (!bytes || bytes.length < 3) return messages;
	let i = 1; // pula o header
	let runningStatus = null;
	while (i < bytes.length) {
		if (bytes[i] & 0x80) i++; // timestamp da próxima mensagem
		if (i >= bytes.length) break;
		let status;
		if (bytes[i] & 0x80) {
			status = bytes[i++];
			runningStatus = status < 0xf0 ? status : null;
		} else {
			status = runningStatus;
			if (status === null) break; // dado sem status: pacote estranho, para por aqui
		}
		if (status >= 0xf0) break; // SysEx e mensagens de sistema: fora do nosso uso
		const type = status & 0xf0;
		const dataLength = (type === 0xc0 || type === 0xd0) ? 1 : 2;
		if (i + dataLength > bytes.length) break;
		messages.push([status, ...bytes.slice(i, i + dataLength)]);
		i += dataLength;
	}
	return messages;
}

function onBleValueChanged(event) {
	const value = event.target.value;
	const bytes = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
	for (const message of parseBleMidiPacket(bytes)) {
		const binding = parseMidiMessage(message);
		if (binding) handleMidiBinding(binding);
	}
}

/** Abre o canal BLE-MIDI de um aparelho já escolhido e liga as notificações. */
async function openBleMidi(device) {
	const server = await device.gatt.connect();
	const service = await server.getPrimaryService(BLE_MIDI_SERVICE);
	const characteristic = await service.getCharacteristic(BLE_MIDI_CHARACTERISTIC);
	await characteristic.startNotifications();
	characteristic.addEventListener('characteristicvaluechanged', onBleValueChanged);
	const name = device.name || 'FootCtrl';
	setLearnBadge(true);
	setMidiStatus(`Pedal conectado via Bluetooth: ${name}`);
	setStatus(`Pedal MIDI conectado: ${name}`);
}

let bleReconnectTimer = null;

/** Reconecta sozinho quando o pedal volta a anunciar (queda de Bluetooth, religar o pedal). */
function scheduleBleReconnect(device) {
	clearTimeout(bleReconnectTimer);
	bleReconnectTimer = setTimeout(async () => {
		try {
			await openBleMidi(device);
		} catch {
			scheduleBleReconnect(device); // pedal ainda fora do ar: tenta de novo
		}
	}, 3000);
}

function watchBleDevice(device) {
	device.addEventListener('gattserverdisconnected', () => {
		setLearnBadge(false);
		setMidiStatus(`Pedal Bluetooth desconectou (${device.name || 'FootCtrl'}). Reconectando sozinho quando ele voltar…`);
		scheduleBleReconnect(device);
	});
}

/**
 * Conecta no pedal Bluetooth pelo seletor do navegador (precisa do toque do músico).
 * Não precisa parear antes nas configurações do celular: o seletor acha o pedal
 * pelo serviço BLE-MIDI — ou pelo nome "FootCtrl", para pedal que não anuncia o serviço.
 * Depois da primeira escolha, o navegador lembra do aparelho e as próximas aberturas
 * reconectam sem seletor (ver initMidiControls).
 */
export async function connectBleMidi() {
	if (!navigator.bluetooth) {
		setMidiStatus('Este navegador não oferece Bluetooth para páginas web. Use o Chrome no Android, ou o pedal via USB.');
		return false;
	}
	try {
		bleDevice = await navigator.bluetooth.requestDevice({
			filters: [
				{ services: [BLE_MIDI_SERVICE] },
				{ namePrefix: 'FootCtrl' },
			],
			optionalServices: [BLE_MIDI_SERVICE],
		});
	} catch {
		setMidiStatus('Nenhum pedal Bluetooth escolhido. Ligue o pedal, deixe o LED azul piscando e toque em Conectar pedal Bluetooth. Se ele estiver conectado nas configurações Bluetooth do celular, desconecte/esqueça lá: pedal conectado ao sistema para de anunciar e demora a aparecer aqui.');
		return false;
	}
	watchBleDevice(bleDevice);
	try {
		await openBleMidi(bleDevice);
	} catch {
		setMidiStatus('Achei o pedal, mas não consegui abrir o canal MIDI dele. Se o app do pedal (CubeSuite) estiver conectado nele, feche o app e tente de novo — o pedal só conversa com um aparelho por vez.');
		scheduleBleReconnect(bleDevice);
		return false;
	}
	return true;
}

/** Ao abrir o app, reconecta no pedal Bluetooth já autorizado antes, sem seletor. */
async function reconnectKnownBleDevice() {
	if (!navigator.bluetooth?.getDevices) return;
	try {
		const devices = await navigator.bluetooth.getDevices();
		const known = devices.find(d => (d.name || '').startsWith('FootCtrl')) ?? devices[0];
		if (!known) return;
		bleDevice = known;
		watchBleDevice(bleDevice);
		await openBleMidi(bleDevice);
	} catch {
		if (bleDevice) scheduleBleReconnect(bleDevice);
	}
}

/** Selinho BT no botão Learn: estado do pedal Bluetooth, sem virar o ícone da função. */
function setLearnBadge(on) {
	const el = document.getElementById('learn-bt-badge');
	if (el) el.style.display = on ? '' : 'none';
}

function setMidiStatus(text) {
	const el = document.getElementById('midi-status');
	if (el) el.textContent = text;
}

/** Liga o ouvinte em todas as entradas MIDI atuais e mostra quem está conectado. */
function attachInputs() {
	if (!midiAccess) return;
	const names = [];
	for (const input of midiAccess.inputs.values()) {
		input.onmidimessage = onMidiMessage;
		if (input.state === 'connected') names.push(input.name || 'Aparelho MIDI');
	}
	setMidiStatus(names.length > 0
		? `Pedal conectado via USB: ${names.join(', ')}`
		: 'Nenhum pedal USB encontrado. Plugue o pedal (no celular, via cabo/OTG) ou use o botão Conectar pedal Bluetooth.');
	if (names.length > 0) setStatus(`Pedal MIDI conectado: ${names.join(', ')}`);
}

/**
 * Pede acesso MIDI ao navegador (a permissão é pedida uma vez) e liga as entradas USB.
 * Chamado pelo botão "Conectar pedal USB" — e sozinho ao abrir, se a permissão já existir.
 */
export async function connectMidi() {
	if (!navigator.requestMIDIAccess) {
		setMidiStatus('Este navegador não oferece MIDI para páginas web (no iPhone, por exemplo, não há esse suporte). Use o Chrome no Android ou no computador.');
		return false;
	}
	try {
		midiAccess = await navigator.requestMIDIAccess({ sysex: false });
	} catch {
		setMidiStatus('Permissão MIDI negada. Toque em Conectar pedal e permita o acesso para usar o pedal.');
		return false;
	}
	midiAccess.onstatechange = attachInputs; // USB plugou/desplugou: religa sozinho
	attachInputs();
	return true;
}

/** Liga os botões de conectar e, se a permissão já foi dada antes, conecta o USB sem pedir nada. */
export function initMidiControls() {
	reconnectKnownBleDevice();
	const usbButton = document.getElementById('midi-connect');
	if (usbButton) {
		usbButton.textContent = 'Conectar pedal USB';
		usbButton.addEventListener('click', connectMidi);
		// O botão Bluetooth nasce aqui para o index.html não precisar mudar;
		// ele só aparece onde o navegador oferece Web Bluetooth (Chrome Android/computador).
		if (navigator.bluetooth) {
			const bleButton = document.createElement('button');
			bleButton.id = 'midi-connect-ble';
			bleButton.className = 'controls-btn';
			bleButton.type = 'button';
			bleButton.textContent = 'Conectar pedal Bluetooth';
			bleButton.addEventListener('click', connectBleMidi);
			usbButton.after(bleButton);
		}
		setMidiStatus('Pedal MIDI: no celular, use Conectar pedal Bluetooth; plugado, Conectar pedal USB.');
	}
	if (navigator.permissions?.query && navigator.requestMIDIAccess) {
		navigator.permissions.query({ name: 'midi' })
			.then(result => { if (result.state === 'granted') connectMidi(); })
			.catch(() => { /* navegador sem consulta de permissão: espera o botão */ });
	}
}
