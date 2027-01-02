import { localAnswer, localBuilder } from "./offline-data";
import { button, el, range, pressed } from "./controls";
import { icon } from "./icons";
import { setDraft, input, showChat, speaker, type Example } from "./chat";
import { type Packet, resolveLocal } from "./discovery";

import { spec, type Key } from "../../src/explain/core/catalog";
import {
	comparisonMode,
	propose,
	Timeline,
	visible,
	is3D,
	type CameraOffset,
	type DocumentState,
	type Element3D,
} from "../../src/explain/core/scenario";
import { check, type Proposal } from "../../src/explain/core/protocol";
import type { studio } from "./space/render";
import * as views from "../../src/explain/views/scenario";
declare global {
	interface Window {
		exploreExplain?: (input: string | null) => Promise<Packet>;
	}
}
function text(kind: string, words: string) {
	const div = document.createElement("div");
	div.className = kind;
	div.textContent = words;
	return div;
}
function add(host: HTMLElement, label: string, fn: () => void, style = "") {
	const b = document.createElement("button");
	b.type = "button";
	b.className = style;
	b.textContent = label;
	b.onclick = fn;
	host.append(b);
	return b;
}
type Entry = {
	q: string;
	example?: Example;
	reply: string;
	doc?: DocumentState;
	options?: string[];
	raw?: string;
	confirmation?: { base: number; parts: string[] };
};
const flat = el<HTMLCanvasElement>("flat"),
	space = el<HTMLCanvasElement>("space"),
	lab = el("lab"),
	panel = el("scene");
let history: Entry[] = [];
let timeline = new Timeline();
let showing = false,
	folded = false,
	request: AbortController | undefined,
	asked = "",
	selectedExample: Example | undefined,
	running = false,
	frame = 0;
let sceneControls: typeof import("./scene-controls").sceneControls;
let diagramAt: typeof import("../../src/explain/views/scenario-drawing").diagramAt;
let viewer: ReturnType<typeof studio> | undefined;
let clearance: typeof import("../../src/explain/views/clearance").clearance;
let legacy: (q: string, p: Proposal, signal: AbortSignal) => Promise<void>;
const live =
	typeof window.exploreExplain === "function" ||
	typeof window.askExplain === "function";
const note = (v = "") => {
	el("notice").hidden = !v;
	el("notice").textContent = v;
};
const status = (v = "") => {
	el("status3d").hidden = !v;
	el("status3d").textContent = v;
};
const active = () =>
	timeline.current && !folded ? timeline.current : undefined;
function clearConfirmation() {
	const last = history.at(-1);
	if (last) delete last.confirmation;
}
function cancel() {
	if (!request) return;
	request.abort();
	request = undefined;
	if (asked && !input.value) setDraft(asked, selectedExample);
	selectedExample = undefined;
	if (asked && live) void window.exploreExplain?.(null).catch(() => {});
	asked = "";
	status();
}
function stop() {
	if (!running) return;
	running = false;
	cancelAnimationFrame(frame);
	button("startMotion").replaceChildren(icon("play"));
	button("startMotion").setAttribute("aria-label", "再生");
}
function scenes(doc: DocumentState) {
	return doc.comparison ? [doc.comparison, doc.scene] : [doc.scene];
}
function syncComparison(doc: DocumentState) {
	const pair = button("pairView");
	const mode = comparisonMode(doc);
	const dual = !!(doc.comparison || doc.overview);
	lab.classList.toggle("dual", dual);
	pressed(pair, dual);
	pair.disabled = !!request || !mode;
	if (dual) pair.title = "比較を閉じる";
	else if (mode === "overview") pair.title = "全景を固定して現在の視点と比較";
	else if (mode === "previous") pair.title = "変更前と比較";
	else pair.title = "視点や条件を変えると比較できます";
}
let painted:
	| { doc: DocumentState; width: number; height: number; progress: number }
	| undefined;
function paint() {
	const doc = active();
	if (!showing || !doc) return;
	const items = scenes(doc),
		s = doc.scene,
		t = views.duration(s),
		p = s.progress;
	range("scrub").value = String(p);
	el("moment").textContent = (p * t).toFixed(1) + " 秒";
	const values = items.map(
		(it, i) =>
			(items.length > 1 ? (i ? "現在　" : "比較元　") : "") +
			views.conclusion(
				it,
				(it.motion || it.staging?.events.length) && it === doc.comparison
					? it.progress
					: p,
			).summary,
	);
	if (doc.overview) values.unshift("全景（固定）");
	for (const highlight of s.steps[s.step]!.highlight ?? []) {
		const parts: Record<string, string> = {
			ear: "取っ手",
			driver: "駆動側",
			driven: "従動側",
			gap: "通過する空間",
			lid: "ふた",
			hinge: "蝶番",
			drawbridge: "橋桁",
		};
		const [id, part] = highlight.split(".");
		const n = visible(s).find((n) => n.id === id);
		if (n)
			values.push(
				"注目　" + spec(n.key).title + (part ? "の" + parts[part] : ""),
			);
	}
	const readings = el("readings");
	if (
		readings.children.length !== values.length ||
		values.some((v, i) => readings.children[i]?.textContent !== v)
	)
		readings.replaceChildren(...values.map((v) => text("value", v)));
	if (visible(s).some(is3D)) {
		if (!viewer) return;
		const width = space.clientWidth,
			height = space.clientHeight;
		// The chat, the controls and ResizeObserver can all request the same frame.
		if (
			painted?.doc === doc &&
			painted.progress === p &&
			painted.width === width &&
			painted.height === height
		)
			return;
		viewer.draw(items, p, doc.camera, doc.overview);
		painted = { doc, width, height, progress: p };
		return;
	}
	drawFlat(flat, items, p);
}
function drawFlat(
	flat: HTMLCanvasElement,
	items: ReturnType<typeof scenes>,
	p: number,
	trial = false,
) {
	const ctx = flat.getContext("2d"),
		w = trial ? 640 : flat.clientWidth,
		h = trial ? 400 : flat.clientHeight;
	if (trial) check(ctx);
	if (!ctx || !w || !h) return;
	const d = Math.min(2, devicePixelRatio);
	if (flat.width !== Math.round(w * d)) flat.width = Math.round(w * d);
	if (flat.height !== Math.round(h * d)) flat.height = Math.round(h * d);
	ctx.setTransform(d, 0, 0, d, 0, 0);
	ctx.clearRect(0, 0, w, h);
	const across = w >= 580,
		dx = across ? w / items.length : w,
		dy = across ? h : h / items.length;
	for (const [i, it] of items.entries()) {
		ctx.save();
		ctx.translate(across ? dx * i : 0, across ? 0 : dy * i);
		ctx.beginPath();
		ctx.rect(0, 0, dx, dy);
		ctx.clip();
		const key = views.origin(it).key;
		if (key === "clearance") clearance(ctx, dx, dy);
		else if (key === "ratio") views.ratioAt(ctx, it, dx, dy);
		else diagramAt(ctx, { ...it, progress: p }, dx, dy);
		ctx.restore();
	}
}
function aim(camera?: CameraOffset) {
	const doc = active();
	if (!doc || space.hidden) return;
	const pending = !!request;
	if (pending) cancel();
	const next = { ...doc, camera };
	if (next.overview && !comparisonMode(next)) delete next.overview;
	timeline.commit(next, timeline.revision, "position");
	syncComparison(next);
	if (pending) render();
	else paint();
}
function seek(p: number, automatic = false) {
	const state = active();
	if (!state) return;
	timeline.commit(
		{ ...state, scene: { ...state.scene, progress: p } },
		timeline.revision,
		automatic ? "frame" : "position",
	);
	paint();
}
function play() {
	const s = active()?.scene;
	if (!s || !views.duration(s)) return;
	const n = visible(s).find((v) => spec(v.key).axis === "lift");
	if (n?.values.occupied === "yes") {
		note("橋の上に荷物があります。");
		return;
	}
	running = true;
	button("startMotion").replaceChildren(icon("pause"));
	button("startMotion").setAttribute("aria-label", "一時停止");
	const length = views.duration(s) * 1000;
	const offset = (s.progress === 1 ? 0 : s.progress) * length;
	let start: number | undefined;
	function tick(t: number) {
		if (!running) return;
		// Rendering the first view may compile shaders. Start timing when it's visible.
		start ??= t - offset;
		const p = Math.max(0, Math.min(1, (t - start) / length));
		if (active()?.scene.progress !== p) seek(p, true);
		if (p === 1) stop();
		else frame = requestAnimationFrame(tick);
	}
	frame = requestAnimationFrame(tick);
}
function release() {
	painted = undefined;
	viewer?.dispose();
	viewer = undefined;
	space.hidden = true;
	flat.hidden = false;
}
async function present(
	doc: DocumentState,
	owner: AbortController,
	base: number,
	mode: "edit" | "undo" | "position" | "presentation" = "edit",
) {
	owner.signal.throwIfAborted();
	const three = visible(doc.scene).some(is3D);
	const presentation = mode === "presentation";
	// Automatic frames keep advancing during lookup and preparation. Read their
	// time immediately before the first draw, without replacing the running clock.
	const progress = () => {
		if (presentation) doc.scene.progress = active()!.scene.progress;
		return doc.scene.progress;
	};
	const commit = () => {
		owner.signal.throwIfAborted();
		timeline.commit(doc, base, mode === "presentation" ? "edit" : mode);
		if (!presentation) stop();
	};
	for (const s of scenes(doc)) views.conclusion(s);
	if (three) {
		const pending = el("turns").querySelector(".preparing");
		if (pending)
			pending.textContent =
				"「" + views.title(doc.scene) + "」の3Dモデルを準備しています…";
		status(
			visible(doc.scene).some((n) => n.key === "pair")
				? views.conclusion(doc.scene).summary + " ・ 立体を準備中…"
				: "立体を準備中…",
		);
		const [{ studio }, widgets] = await Promise.all([
			import("./space/render"),
			import("./scene-controls"),
		]);
		sceneControls = widgets.sceneControls;
		owner.signal.throwIfAborted();
		viewer ??= studio(space, aim);
		const apply = await viewer.prepare(scenes(doc), owner.signal);
		owner.signal.throwIfAborted();
		if (timeline.revision !== base)
			throw new Error("条件が変わったため反映しませんでした。");
		apply(progress(), doc.camera, commit);
	} else {
		const keys = scenes(doc).map((s) => views.origin(s).key);
		if (
			!diagramAt &&
			keys.some((key) => key !== "ratio" && key !== "clearance")
		)
			({ diagramAt } =
				await import("../../src/explain/views/scenario-drawing"));
		if (keys.includes("clearance"))
			({ clearance } = await import("../../src/explain/views/clearance"));
		owner.signal.throwIfAborted();
		drawFlat(document.createElement("canvas"), scenes(doc), progress(), true);
		commit();
		release();
	}
	folded = false;
	flat.hidden = three;
	space.hidden = !three;
	status();
}
function start(q = "") {
	clearConfirmation();
	if (!q) stop();
	const changed = !!asked && !q;
	cancel();
	note(changed ? "条件が変わったため反映しませんでした。" : "");
	asked = q;
	request = new AbortController();
	render(!!q);
	return request;
}
function failed(reason: unknown) {
	const message =
		reason instanceof Error && /[ぁ-龯]/.test(reason.message)
			? reason.message
			: "表示を準備できませんでした。前の条件を保っています。";
	if (!active() || !visible(active()!.scene).some(is3D)) release();
	status();
	return message;
}
async function apply(
	doc: DocumentState,
	mode: "edit" | "undo" | "position" = "edit",
	animate = false,
) {
	const owner = start();
	try {
		await present(doc, owner, timeline.revision, mode);
		if (animate) play();
	} catch (error) {
		if (request === owner) note(failed(error));
	} finally {
		if (request === owner) {
			request = undefined;
			render();
		}
	}
}
function direct(changes: object[], choices: Key[] = []) {
	try {
		const base = timeline.revision;
		const result = propose(
			JSON.stringify({ kind: "edit", version: 1, base, changes }),
			{ base, choices, sources: {} },
			active(),
		);
		if ("doc" in result) void apply(result.doc, "edit", result.animate);
	} catch (e) {
		cancel();
		stop();
		render();
		note(failed(e));
	}
}
function controls(doc: DocumentState) {
	const s = doc.scene,
		list = visible(s);
	const panel = el("actions");
	panel.replaceChildren();
	if (
		s.steps.length > 1 &&
		!(doc.comparison && s.nodes === doc.comparison.nodes)
	) {
		for (const [i, step] of s.steps.entries()) {
			const b = add(
				panel,
				i + 1 + "　" + views.title({ ...s, step: i }),
				() =>
					void apply(
						{
							...doc,
							camera: undefined,
							comparison:
								doc.comparison && doc.comparison.steps[i]
									? { ...doc.comparison, selected: undefined, step: i }
									: undefined,
							previous: doc.previous?.steps[i]
								? { ...doc.previous, selected: undefined, step: i }
								: doc.previous,
							scene: { ...s, selected: undefined, step: i, progress: 1 },
						},
						"position",
					),
			);
			pressed(b, s.step === i);
			b.title = step.focus;
		}
	}
	function field(n: Element3D, k: string, caption: string) {
		const r = spec(n.key).fields![k]!;
		if (!("min" in r)) return;
		const l = document.createElement("label"),
			value = document.createElement("input");
		l.textContent = caption;
		value.type = "number";
		value.min = String(r.min);
		value.max = String(r.max);
		value.step = String(r.step);
		value.value = String(n.values[k]);
		value.onchange = () =>
			direct([{ target: n.id, set: { [k]: Number(value.value) } }]);
		l.append(value);
		panel.append(l);
	}
	if (list.some(is3D))
		sceneControls(
			() => active()!,
			panel,
			direct,
			apply,
			add,
			field,
			() => library(doc),
			!!request,
		);
	const drive = s.nodes.find((n) => n.key === "ratio");
	if (drive) {
		field(drive, "teeth", "駆動側");
		field(drive, "others", "従動側");
	}
	if (!panel.childElementCount)
		panel.append(text("", "次の質問で条件を変えられます。"));
}
const suggestions: Partial<Record<Key, string[]>> = {
	clearance: ["鋼の跳ね橋を立体で見たい", "木製の跳ね橋を見たい"],
	"bascule-bridge": [
		"上から見たい",
		"木の橋と比べて",
		"この川の橋を一度ずつ渡れる？",
	],
	"dutch-canal": ["鋼の橋と比べて", "橋を開いて"],
	mug: ["上から中を見たい", "隣にやかんを置いて"],
	kettle: ["隣にマグを置いて", "横から見たい"],
	"station-platform": ["改札から見たい", "昔と今の駅を比べたい"],
	flight: ["操縦室に入って"],
	"waterfall-basin": ["滝つぼに近づいて", "ここから上を見たい"],
	ratio: ["大きい方を36枚にして前と比べて"],
	chest: ["ふたを開けて", "上から見たい"],
};
function render(scroll = false) {
	if (!showing) return;
	const doc = active(),
		s = doc?.scene,
		thread = el("thread"),
		turns = el("turns");
	const canvas = document.body.className === "canvas",
		host = el(canvas ? "messages" : "rail");
	if (lab.parentNode !== host) host.append(lab);
	const top = thread.scrollTop;
	turns.replaceChildren();
	if (!history.length && s)
		turns.append(speaker(false), text("answer", views.conclusion(s).text));
	for (const entry of history) {
		turns.append(
			text("user", entry.q),
			speaker(live),
			text("answer", entry.reply),
		);
		for (const option of entry.options ?? [])
			add(
				turns,
				option,
				() => {
					if (option === "再試行") {
						setDraft("");
						void askScene(entry.q, undefined, entry.example);
					} else {
						setDraft(option + "を");
						input.focus();
					}
				},
				"choice",
			);
		const pending = entry.confirmation;
		if (pending && pending.base === timeline.revision)
			add(
				turns,
				"この組み合わせで探す",
				() => {
					if (
						request ||
						entry.confirmation !== pending ||
						pending.base !== timeline.revision
					)
						return;
					void askScene(pending.parts.join("と") + "を並べて", pending.parts);
				},
				"choice",
			);
		const saved = entry.doc;
		if (saved && doc !== saved)
			add(
				turns,
				views.title(saved.scene) + " に戻す",
				() => void apply(saved),
				"saved",
			);
	}
	if (asked) turns.append(text("user", asked));
	if (request && (asked || !doc))
		turns.append(
			text(
				"answer preparing",
				el("status3d").textContent ||
					(asked ? "質問を確認しています…" : "シーンを準備しています…"),
			),
		);
	showChat(
		doc ? "preview" : history.length || request || folded ? "chat" : "home",
		!!request,
	);
	lab.hidden = !doc;
	el("sets").inert = !!request;
	button("reopen").hidden = !folded || !timeline.current;
	panel.hidden = !doc;
	el("suggest").replaceChildren();
	if (s && doc) {
		controls(doc);
		el("sceneTitle").textContent = views.title(s);
		const three = visible(s).some(is3D);
		el(three ? "space" : "flat").ariaLabel = views.conclusion(s).text;
		button("back").disabled = !timeline.before;
		syncComparison(doc);
		el("motion").hidden = !views.duration(s);
		el("length").textContent = Number(views.duration(s).toFixed(1)) + " 秒";
		const k = s.nodes.find((n) => n.key === "ratio")?.key ?? visible(s)[0]!.key;
		for (const q of suggestions[k] ?? [])
			add(el("suggest"), q, () => void askScene(q)).disabled = !!request;
		paint();
	}
	thread.scrollTop = top;
	if (scroll)
		requestAnimationFrame(() => {
			const last = turns
				.querySelectorAll<HTMLElement>(".user")
				.item(turns.querySelectorAll(".user").length - 1);
			thread.scrollTop = last
				? last.getBoundingClientRect().top -
					thread.getBoundingClientRect().top +
					thread.scrollTop -
					10
				: 0;
			if (!canvas) el("rail").scrollTop = 0;
		});
}
async function askScene(
	q: string,
	confirmed?: string[],
	preset?: Proposal | Example,
) {
	if (request || !q.trim()) return;
	const owner = start(q),
		signal = owner.signal,
		base = timeline.revision,
		current = active();
	const inquiry = {
		confirmed,
		question: q,
		base,
		current,
	};
	const example = preset && "template" in preset ? preset : undefined;
	selectedExample = example;
	const entry: Entry = { q, reply: "", example };
	try {
		if (preset && "ops" in preset) {
			await legacy(q, preset, signal);
			return;
		}
		if (example) {
			check(!live);
			const { expand } = await import("../../src/explain/core/templates");
			inquiry.current = { scene: expand(example.template) };
		}
		const data = live
			? (await import("./scene-requests")).encodeInquiry(inquiry)
			: JSON.stringify({
					...inquiry,
					current: current && { ...current, camera: undefined },
				});
		if (live && new TextEncoder().encode(data).length > 4096)
			throw new Error(
				"質問と表示条件が大きすぎます。比較を閉じるか、質問を分けてください。",
			);
		signal.throwIfAborted();
		check(!live || window.exploreExplain);
		const packet = window.exploreExplain
			? await window.exploreExplain(data)
			: example
				? localBuilder(inquiry).pack({
						kind: "edit",
						base,
						changes: example.changes,
					})
				: await localAnswer(inquiry);
		if (request !== owner || timeline.revision !== base) return;
		if (live && !packet.plan)
			check(
				(!!current && packet.route === "current") ||
					["clarify", "unsupported"].includes(JSON.parse(packet.raw)?.kind),
			);
		if (packet.searches?.some((s) => s.mode === "text"))
			note("埋め込みを利用できない検索は、全文検索で候補を探しました。");
		const result = live
			? (await import("./intent")).resolveAI(packet, inquiry)
			: resolveLocal(packet, inquiry);
		if (request !== owner || timeline.revision !== base) return;
		if ("legacy" in result) {
			await legacy(q, result.legacy, signal);
			return;
		}
		if ("doc" in result) {
			const { doc } = result;
			await present(
				doc,
				owner,
				base,
				result.presentation ? "presentation" : "edit",
			);
			if (request !== owner) return;
			entry.reply =
				("reply" in result &&
					typeof result.reply === "string" &&
					result.reply) ||
				scenes(doc)
					.map((s) => views.conclusion(s).text)
					.join("\n");
			entry.doc = doc;
			entry.raw = packet.raw;
			if (result.animate) play();
		} else {
			entry.reply = result.message;
			if ("confirmed" in result)
				entry.confirmation = { parts: result.confirmed as string[], base };
			entry.options = result.options;
		}
	} catch (error) {
		if (request !== owner) return;
		entry.reply = failed(error);
		entry.options = ["再試行"];
		if (!input.value) setDraft(q, example);
	}
	if (request !== owner) return;
	request = undefined;
	asked = "";
	selectedExample = undefined;
	history.push(entry);
	if (history.length > 64) history.shift();
	render(true);
}
let browsing = false;
async function library(doc?: DocumentState, template?: string) {
	if (request || browsing) return;
	browsing = true;
	const current = timeline;
	const base = timeline.revision;
	const valid = () =>
		showing && current === timeline && base === timeline.revision && !request;
	try {
		const m = await import("./scene-library");
		if (!valid()) return;
		const scene = template
			? m.example(template)
			: await m.browse(doc, valid, note);
		if (scene && valid()) await apply({ scene });
	} catch (e) {
		if (valid()) note(failed(e));
	} finally {
		browsing = false;
	}
}
button("savedScenes").hidden = !window.sceneLibrary;
button("startMotion").onclick = () => {
	if (request) {
		cancel();
		render();
	}
	if (running) stop();
	else play();
};
range("scrub").oninput = () => {
	const p = Number(range("scrub").value);
	if (request) {
		cancel();
		render();
	}
	stop();
	seek(p);
};
button("back").onclick = () => {
	if (timeline.before) void apply(timeline.before, "undo");
};
button("pairView").onclick = () => {
	const doc = active();
	if (!doc) return;
	if (comparisonMode(doc) === "overview") {
		timeline.commit(
			{ ...doc, overview: !doc.overview },
			timeline.revision,
			"edit",
		);
		render();
	} else direct([{ compare: doc.comparison ? "off" : "previous" }]);
};
button("inspect").onclick = () => {
	const raw = history.findLast(
		(h) => h.doc?.scene.nodes === active()?.scene.nodes,
	)?.raw;
	document.querySelector("pre")!.textContent = JSON.stringify(
		{
			revision: timeline.revision,
			proposal: raw ? JSON.parse(raw) : undefined,
			state: active(),
		},
		null,
		2,
	);
	document.querySelector("dialog")!.showModal();
};
button("reopen").onclick = () => {
	if (timeline.current) void apply(timeline.current, "position");
};
button("fold").onclick = () => {
	clearConfirmation();
	cancel();
	stop();
	folded = true;
	release();
	render();
};
new ResizeObserver(paint).observe(el("surface"));
space.addEventListener("webglcontextlost", (e) => {
	e.preventDefault();
	cancel();
	stop();
	render();
	note("描画環境が失われました。復帰を待っています。");
});
space.addEventListener("webglcontextrestored", () => {
	painted = undefined;
	note();
	requestAnimationFrame(paint);
});
export const explorer = {
	async receive(q: string, packet: Packet, owner: AbortController) {
		const base = timeline.revision;
		const query = { question: q, base: 0 };
		if (live && !packet.plan)
			check(["clarify", "unsupported"].includes(JSON.parse(packet.raw)?.kind));
		const result = live
			? (await import("./intent")).resolveAI(packet, query)
			: resolveLocal(packet, query);
		owner.signal.throwIfAborted();
		if ("message" in result) return { message: result.message };
		check("doc" in result);
		const { doc, animate } = result;
		try {
			await present(doc, owner, base);
		} catch (error) {
			if (!showing) release();
			status();
			throw error;
		}
		const reply = scenes(doc)
			.map((s) => views.conclusion(s).text)
			.join("\n");
		history.push({ q, reply, doc, raw: packet.raw });
		if (history.length > 64) history.shift();
		return { animate };
	},
	library,
	get chat() {
		return { history, timeline, folded };
	},
	restoreChat(saved?: {
		history: Entry[];
		timeline: Timeline;
		folded: boolean;
	}) {
		history = saved?.history ?? [];
		timeline = saved?.timeline ?? new Timeline();
		folded = saved?.folded ?? false;
	},
	beginMotion: play,
	handoff() {
		request = undefined;
		asked = "";
	},
	show(next: typeof legacy) {
		legacy = next;
		showing = true;
		render(true);
		if (active() && !viewer && visible(active()!.scene).some(is3D))
			return apply(active()!, "position");
	},
	switchMode() {
		render(true);
	},
	hide() {
		clearConfirmation();
		showing = false;
		cancel();
		stop();
		release();
		lab.hidden = true;
		button("reopen").hidden = true;
		el("sets").inert = false;
	},
	submit(q: string, preset?: Proposal | Example) {
		if (request) {
			cancel();
			if (!q) {
				render();
				return;
			}
		}
		void askScene(q, undefined, preset);
	},
	get answering() {
		return !!asked;
	},
	get busy() {
		return !!request;
	},
};
