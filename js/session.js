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
// Cada item tem flag própria com versão: item novo (ou nova versão de um item)
// é semeado uma vez para todo mundo, inclusive quem já usa o app; item excluído
// não ressuscita. Para atualizar um item de fábrica, suba a versão dele aqui.
const FACTORY_ITEMS = [
	{ kind: 'kit', url: './factory/NakedDrumKit.kit', flag: 'factory:seeded:NakedDrumKit@2' },
	{ kind: 'style', url: './factory/8BeatPop.style', flag: 'factory:seeded:8BeatPop@1' },
	{ kind: 'style', url: './factory/16BeatBallad.style', flag: 'factory:seeded:16BeatBallad@2' },
];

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
	const pending = [];
	for (const item of FACTORY_ITEMS) {
		if (!(await dbLoad(item.flag))) pending.push(item);
	}
	if (!pending.length) return;

	const hadKits = state.kits.length > 0;
	const hadStyles = state.styles.length > 0;
	const prevActiveStyle = state.activeStyleIndex;
	const keepKit = (id) => {
		const [ki, si] = document.getElementById(id).value.split(':').map(Number);
		return state.kits[ki] ? { entry: state.kits[ki], si } : null;
	};
	const keep = hadKits
		? { rhythm: keepKit('kit-select-rhythm'), sub: keepKit('kit-select-sub') }
		: null;

	try {
		setStatus('Carregando conteúdo de fábrica...');
		let firstStyle = null;
		for (const item of pending) {
			const file = await fetchFactoryFile(item.url);
			if (item.kind === 'kit') {
				const entry = await loadKitFile(file, null, false);
				if (!entry) throw new Error('kit de fábrica inválido');
				await saveKit(entry, file);
				updateKitSelect(-1, keep);
			} else {
				const entry = await loadStyleFile(file);
				if (!entry) throw new Error('style de fábrica inválido');
				await saveStyle(entry, file);
				firstStyle ??= entry;
			}
			await dbSave(item.flag, true);
		}
		if (!hadStyles && firstStyle) {
			const idx = state.styles.indexOf(firstStyle);
			applyStyle(idx);
			document.getElementById('style-select').value = idx;
			await syncStyleManifest();
		} else if (prevActiveStyle >= 0) {
			document.getElementById('style-select').value = prevActiveStyle;
		}
		await dbSave(FACTORY_SEEDED, true);
		setStatus(hadKits || hadStyles
			? 'Conteúdo de fábrica adicionado à biblioteca.'
			: 'Kit e styles de fábrica prontos. Aperte Start!');
	} catch (e) {
		console.warn('Semeadura de fábrica não realizada:', e);
		if (!hadKits && !hadStyles) setStatus('Carregue um .kit e um .style para começar.');
	}
}
