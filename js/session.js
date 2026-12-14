// ==================================================================================================
// SESSION — restaura os kits/styles salvos na sessão anterior ao abrir o app
// ==================================================================================================

import { state } from './state.js';
import { dbLoad, dbSave } from './persistence.js';
import { setStatus } from './ui.js';
import { loadKitFile, updateKitSelect } from './kit-loader.js';
import { loadStyleFile, applyStyle } from './style-loader.js';
import {
	STYLE_MANIFEST, KIT_MANIFEST, STYLE_ACTIVE, LEGACY_KIT_KEY, FACTORY_SEEDED,
	saveKit, saveStyle, syncStyleManifest,
} from './library.js';

// Conteúdo de fábrica que acompanha o app (pasta factory/ no repositório).
// Trocar o nome do style demo é só mudar esta constante.
const FACTORY_KIT_URL = './factory/NakedDrumKit.kit';
const FACTORY_STYLE_URL = './factory/16BeatBallad.style';

/** Recarrega kits e styles salvos na sessão anterior (o app é um PWA offline, sem servidor). */
export async function restoreLastSession() {
	const [kitManifest, styleManifest] = await Promise.all([
		dbLoad(KIT_MANIFEST),
		dbLoad(STYLE_MANIFEST),
	]);
	let restored = false;

	// Kits. Sem manifesto = versão antiga, que guardava só um kit sob a chave 'kit'.
	const kitKeys = Array.isArray(kitManifest) ? kitManifest : [LEGACY_KIT_KEY];
	for (const key of kitKeys) {
		const kf = await dbLoad(key);
		if (!kf) continue;
		setStatus('Restaurando kits da última sessão...');
		if (await loadKitFile(kf, key, false)) restored = true;
	}
	if (state.kits.length > 0) updateKitSelect(); // monta os selects (e decodifica) uma vez só

	// Styles. Sem manifesto (null) = versão antiga: varredura sequencial style:0, style:1...
	let styleKeys = styleManifest;
	if (!Array.isArray(styleKeys)) {
		styleKeys = [];
		for (let i = 0; await dbLoad(`style:${i}`); i++) styleKeys.push(`style:${i}`);
	}
	for (const key of styleKeys) {
		const sf = await dbLoad(key);
		if (!sf) continue;
		setStatus(`Restaurando style ${key}...`);
		if (await loadStyleFile(sf, key)) restored = true;
	}

	if (state.styles.length > 0) {
		const savedActive = await dbLoad(STYLE_ACTIVE);
		const targetIdx = (Number.isInteger(savedActive) && savedActive >= 0 && savedActive < state.styles.length)
			? savedActive : state.styles.length - 1;
		applyStyle(targetIdx);
		document.getElementById('style-select').value = targetIdx;
	}

	if (!restored) setStatus('Carregue um .kit e um .style para começar.');

	await seedFactoryContent();
}

/** Baixa um arquivo de fábrica e devolve como File, igual a um importado pelo usuário. */
async function fetchFactoryFile(url) {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
	const blob = await res.blob();
	return new File([blob], url.split('/').pop());
}

/**
 * Semeia o kit e o style de fábrica na biblioteca, uma única vez (inclusive para
 * quem já usava o app). Eles viram itens normais da biblioteca: dá para excluir,
 * e a flag FACTORY_SEEDED impede que voltem na próxima abertura.
 * Para quem já tinha kit/style selecionados, a semeadura não rouba a seleção;
 * para usuário novo, já deixa kit e style prontos para apertar Start.
 * Se a busca falhar (arquivo ausente, offline na primeira vez), tenta de novo
 * na próxima abertura — a flag só é gravada depois que os dois carregam.
 */
async function seedFactoryContent() {
	if (await dbLoad(FACTORY_SEEDED)) return;

	const hadKits = state.kits.length > 0;
	const hadStyles = state.styles.length > 0;
	const prevActiveStyle = state.activeStyleIndex;
	// Seleção atual de kits, para a semeadura não roubá-la de quem já usa o app
	const keepKit = (id) => {
		const [ki, si] = document.getElementById(id).value.split(':').map(Number);
		return state.kits[ki] ? { entry: state.kits[ki], si } : null;
	};
	const keep = hadKits
		? { rhythm: keepKit('kit-select-rhythm'), sub: keepKit('kit-select-sub') }
		: null;

	try {
		setStatus('Carregando kit e style de fábrica...');
		const [kitFile, styleFile] = await Promise.all([
			fetchFactoryFile(FACTORY_KIT_URL),
			fetchFactoryFile(FACTORY_STYLE_URL),
		]);

		const kitEntry = await loadKitFile(kitFile, null, false);
		if (!kitEntry) throw new Error('kit de fábrica inválido');
		await saveKit(kitEntry, kitFile);
		// Com keep, os selects são remontados sem trocar o kit que já estava tocando;
		// sem kits anteriores, o de fábrica já fica selecionado nos dois canais
		updateKitSelect(-1, keep);

		const styleEntry = await loadStyleFile(styleFile);
		if (!styleEntry) throw new Error('style de fábrica inválido');
		await saveStyle(styleEntry, styleFile);
		if (!hadStyles) {
			const idx = state.styles.indexOf(styleEntry);
			applyStyle(idx);
			document.getElementById('style-select').value = idx;
			await syncStyleManifest();
		} else if (prevActiveStyle >= 0) {
			document.getElementById('style-select').value = prevActiveStyle;
		}

		await dbSave(FACTORY_SEEDED, true);
		setStatus(hadKits || hadStyles
			? 'Kit e style de fábrica adicionados à biblioteca.'
			: 'Kit e style de fábrica prontos. Aperte Start!');
	} catch (e) {
		console.warn('Semeadura de fábrica não realizada:', e);
		if (!hadKits && !hadStyles) setStatus('Carregue um .kit e um .style para começar.');
	}
}
