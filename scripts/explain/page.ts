import { localAnswer } from "./offline-data";
import { check, type Op, type Proposal } from "../../src/explain/core/protocol";
import { sky } from "../../src/explain/models/seasons";
import { town } from "../../src/explain/models/bridges";
import { gears } from "../../src/explain/models/gears";
import { drive } from "../../src/explain/models/drive";
import type { Target } from "../../src/explain/views/render";
import { lessonRequest } from "./lesson-request";
import { local, type Model, type Request } from "./requests";
import { el, button, range, pressed, subjects } from "./controls";
import { icon } from "./icons";
import { explorer } from "./explorer";
import { example, input, setDraft, showChat, speaker } from "./chat";

let exploring = false,
	freeDraft = { text: "", example };

declare global {
	interface Window {
		askExplain?: (data: string | null) => Promise<string>;
	}
}
for (const i of document.querySelectorAll<HTMLElement>("[data-icon]"))
	i.append(...Array.from(icon(i.dataset.icon!).childNodes));
const model = el<HTMLCanvasElement>("model"),
	c = model.getContext("2d");
const panel = el("panel"),
	thread = el("thread"),
	messages = el("messages"),
	turns = el("turns"),
	dialog = document.querySelector("dialog")!;
const modes = Array.from(
	document.querySelectorAll<HTMLButtonElement>("[data-mode]"),
);
const topics = Array.from(
	document.querySelectorAll<HTMLButtonElement>("[data-topic]"),
);

const experiments = { sky, town, gears, drive };
let registry: typeof import("../../src/explain/registry").registry;
let controls: typeof import("./lesson-controls");
type Topic = Model["topic"];
type Player = ReturnType<(typeof registry)[Topic]>;
type Turn = {
	q: string;
	reply: string;
	at?: ReturnType<Player["save"]>;
	intro?: ReturnType<typeof controls.opening>;
	ai?: boolean;
};
function story(topic: Topic) {
	const player = registry[topic]();
	const intro = controls.opening(player.session.state);
	const turns: Turn[] = [
		{
			q: subjects[topic].q,
			reply: intro?.answer ?? player.session.answer("explain"),
			at: player.save(),
			intro,
		},
	];
	return {
		...player,
		turns,
		priorQuestion: subjects[topic].q,
		draft: "",
		last: [] as Op[],
	};
}
let stories = new Map<Topic, ReturnType<typeof story>>();
function openStory(topic: Topic) {
	let current = stories.get(topic);
	if (!current) {
		current = story(topic);
		stories.set(topic, current);
	}
	return current;
}
let topic: Topic = "sky",
	book: ReturnType<typeof story>;
let mode = document.body.className;
let running = false,
	frame = 0,
	lastTime = 0,
	targets: Target[] = [];
let pending:
	{ text: string; version: number; controller: AbortController } | undefined;
const live =
	typeof window.askExplain === "function" ||
	typeof window.exploreExplain === "function";
el("engine").textContent = live
	? "Claude"
	: location.protocol === "https:"
		? "ローカル版"
		: "単体版";
el("engine").title = live
	? "選択中の題材で、今回と直前の質問・模型の条件を送ります。自動選択では今回の質問だけを送ります。"
	: "通信なしで、定型の質問と手動操作を利用できます。";
el("autoLabel").hidden = !live;
function notice(text = "") {
	el("notice").textContent = text;
	el("notice").hidden = !text;
}
function speak(text: string, className: string) {
	const div = document.createElement("div");
	div.className = className;
	div.textContent = text;
	return div;
}
function appendTurn(t: Turn, old: boolean) {
	turns.append(speak(t.q, "user"));

	turns.append(speaker(!!t.ai, old), speak(t.reply, "answer"));
	if (t.intro) {
		const data = speak("", "hemispheres");
		for (const item of t.intro.rows) {
			const row = speak("", "hemisphere"),
				mark = document.createElement("strong");
			mark.textContent = item.value;
			row.append(
				speak(item.name, "latitude"),
				"正午 ",
				mark,
				speak(item.day, "day"),
			);
			data.append(row);
		}
		turns.append(data);
	}
	const saved = t.at;
	if (old && saved) {
		const b = document.createElement("button");
		b.className = "saved";
		b.textContent = saved.title + " に戻す";
		b.title = "この回答の条件と再生位置を復元";
		b.prepend(icon("undo"));
		b.onclick = () => {
			manual();
			saved.restore();
			book.priorQuestion = t.q;
			book.last = [];
			sync();
			historyView(true);
		};
		turns.append(b);
	}
}
function historyView(scroll = false) {
	if (exploring) return;
	const keep = thread.scrollTop;
	turns.replaceChildren();
	book.turns.forEach((it, i) =>
		appendTurn(
			it,
			i < book.turns.length - 1 || it.at?.snapshot !== book.session.snapshot,
		),
	);
	if (pending)
		turns.append(
			speak(pending.text, "user"),
			speak("問いに合う条件を確認しています…", "answer"),
		);
	const host = mode === "canvas" ? messages : el("rail");
	if (panel.parentNode !== host) host.append(panel);
	for (const b of modes) pressed(b, b.dataset.mode === mode);
	for (const b of topics) pressed(b, b.dataset.topic === topic);
	showChat("preview", !!pending);
	thread.scrollTop = keep;
	if (scroll)
		requestAnimationFrame(() => {
			if (mode === "canvas") {
				const last = Array.from(
					messages.querySelectorAll<HTMLElement>(".user"),
				).at(-1);
				thread.scrollTop = last
					? last.getBoundingClientRect().top -
						thread.getBoundingClientRect().top +
						thread.scrollTop -
						12
					: 0;
			} else {
				thread.scrollTop = thread.scrollHeight;
				if (matchMedia("(max-width:900px)").matches) el("rail").scrollTop = 0;
			}
		});
}

function options() {
	const s = book.session;
	const list = controls.suggestions(s.state);
	if (s.previous) list.push(s.comparing ? "比較を終える" : "前と比べて");
	const group = el("suggest");
	group.replaceChildren();
	for (const text of list) {
		const chip = document.createElement("button");
		chip.textContent = text;
		chip.append(icon("arrow"));
		chip.disabled = !!pending;
		chip.onclick = () => void ask(text);
		group.append(chip);
	}
}

function paint() {
	const { width: w, height: h } = model.getBoundingClientRect();
	if (!c || !w || !h) return;
	const d = Math.min(2, window.devicePixelRatio || 1);
	if (model.width !== Math.round(w * d) || model.height !== Math.round(h * d)) {
		model.width = Math.round(w * d);
		model.height = Math.round(h * d);
	}
	c.setTransform(d, 0, 0, d, 0, 0);
	targets = book.render(c, model.width / d, model.height / d);
}
function update() {
	if (exploring) return;
	const time = book.session.timeline;
	range("seek").max = String(time.end || 1);
	range("seek").step = String(time.step);
	controls.meter("seek", time.position);
	range("seek").disabled = button("play").disabled = !time.end;
	el("time").textContent = time.format(time.position);
	el("end").textContent = time.format(time.end);
	const stats = book.summaries();
	el("summary").replaceChildren(
		...stats.map((text, i) => {
			const span = document.createElement("span");
			span.textContent =
				(stats.length > 1 ? (i ? "現在　" : "変更前　") : "") + text;
			return span;
		}),
	);
	model.setAttribute("aria-label", book.describe());
	try {
		paint();
	} catch {
		targets = [];
		notice("図の描画に失敗しました。計算結果と操作は引き続き使えます。");
	}
}
function sync() {
	const s = book.session;
	panel.classList.toggle("comparing", s.comparing);
	button("undo").disabled = !s.canUndo;
	button("compare").disabled = !s.previous;
	pressed(button("compare"), s.comparing);
	controls.settings(s.state, s.comparing);
	options();
	update();
}
function playback(on: boolean) {
	const stopped = running && !on;
	cancelAnimationFrame(frame);
	running = on;
	el("summary").setAttribute("aria-live", on ? "off" : "polite");
	button("play").replaceChildren(icon(on ? "pause" : "play"));
	button("play").setAttribute("aria-label", on ? "一時停止" : "再生");
	if (stopped) historyView();
	if (on) {
		lastTime = performance.now();
		frame = requestAnimationFrame(tick);
	}
}
function tick(now: number) {
	if (!running) return;
	const dt = (now - lastTime) / 1000;
	if (dt >= 0.032) {
		lastTime = now;
		const more = book.session.advance(Math.min(0.25, dt));
		update();
		if (!more) playback(false);
	}
	if (running) frame = requestAnimationFrame(tick);
}
function discard() {
	if (!pending) return;
	const q = pending.text;
	pending.controller.abort();
	pending = undefined;
	void window.askExplain?.(null).catch(() => {});
	if (!input.value) setDraft(q);
	historyView();
	options();
}
function manual() {
	discard();
	playback(false);
	notice();
}
function action(x: Op, group?: symbol) {
	manual();
	try {
		book.session.apply([x], book.session.revision, group);
		book.last = [x];
		if (x.op === "play") playback(true);
	} catch (e) {
		notice(e instanceof Error ? e.message : "操作を確認してください。");
	}
	sync();
	historyView();
}
function switchBook(next: Topic) {
	book.draft = input.value;
	topic = next;
	book = openStory(next);
	setDraft(book.draft);
}
function leaveChat() {
	if (exploring) {
		explorer.hide();
		freeDraft = { text: input.value, example };
	} else {
		manual();
		book.draft = input.value;
	}
}
function explore(on: boolean) {
	if (exploring === on) return;
	leaveChat();
	return showMode(on);
}
function showMode(on: boolean) {
	exploring = on;
	notice();
	if (on) setDraft(freeDraft.text, freeDraft.example);
	else setDraft(book.draft);
	if (live)
		el("engine").title = on
			? "Claude に質問・表示条件・候補の説明と操作を、埋め込み検索に検索語を送ります。"
			: "選択中の題材で、今回と直前の質問・模型の条件を送ります。自動選択では今回の質問だけを送ります。";
	pressed(button("explore"), on);
	button("freeChat").hidden = on;
	panel.hidden = on;
	el("autoLabel").hidden = on || !live;
	for (const b of topics) pressed(b, !on && b.dataset.topic === topic);
	if (on)
		return explorer.show(async (q, p, signal) => {
			await prepareLessons();
			signal.throwIfAborted();
			const reply = commitLesson(p, true, true);
			remember(q, reply, true);
		});
	else {
		sync();
		historyView(true);
	}
}
button("explore").onclick = button("freeChat").onclick = () => {
	explore(true);
	input.focus();
};
for (const b of document.querySelectorAll<HTMLButtonElement>("#sets button"))
	b.onclick = async () => {
		await explore(true);
		if (exploring) await explorer.library(undefined, b.dataset.template);
	};

// Only keep the conversation state in this tab. The renderer belongs to the visible chat.
type Chat = {
	free: typeof explorer.chat;
	freeDraft: typeof freeDraft;
	stories: typeof stories;
	topic: Topic;
	exploring: boolean;
};
function changeChat(next?: Chat) {
	const wasFree = exploring;
	leaveChat();
	const free = explorer.chat;
	const title = wasFree
		? free.history[0]?.q ||
			freeDraft.text ||
			(free.timeline.current && el("sceneTitle").textContent)
		: subjects[topic].title;
	if (title || stories.size > 1 || book?.draft || book?.turns.length > 1) {
		const saved = { free, freeDraft, stories, topic, exploring: wasFree };
		const link = document.createElement("button");
		link.textContent = link.title = title || subjects[topic].title;
		link.onclick = () => {
			link.remove();
			changeChat(saved);
		};
		const recent = el("recent");
		recent.prepend(link);
		if (recent.childElementCount > 10) recent.lastElementChild!.remove();
	}
	explorer.restoreChat(next?.free);
	freeDraft = next?.freeDraft ?? { text: "", example: undefined };
	stories = next?.stories ?? new Map();
	topic = next?.topic ?? "sky";
	if (registry) book = openStory(topic);
	range("auto").checked = false;
	showMode(next?.exploring ?? true);
	input.focus();
}
button("newChat").onclick = () => changeChat();

function remember(q: string, reply: string, save: boolean) {
	book.turns.push({ q, reply, at: save ? book.save() : undefined, ai: live });
	if (book.turns.length > 64) book.turns.shift();
	if (save) book.priorQuestion = q;
	sync();
	historyView(true);
}
function commitLesson(p: Proposal, initial: boolean, fromFree = false) {
	const dest = initial ? openStory(p.topic as Topic) : book;
	const version = dest.session.revision;
	const trial = dest.preview(p, initial);
	const canvas = document.createElement("canvas");
	canvas.width = model.clientWidth || 640;
	canvas.height = model.clientHeight || 400;
	const ctx = canvas.getContext("2d");
	check(ctx);
	trial.draw(ctx);
	const last = p.ops.at(-1)!.op;
	if (trial.same && !["play", "pause", "undo", "reset"].includes(last)) {
		dest.last = p.ops;
		return "すでに指定された状態です。" + trial.reply;
	}
	if (initial) dest.session.startNew(p.ops, version);
	else dest.session.apply(p.ops, version);
	if (fromFree) {
		explorer.handoff();
		explore(false);
	}
	if (dest !== book) switchBook(p.topic as Topic);
	book.last = p.ops;
	if (last === "play") playback(true);
	else if (
		initial ||
		p.ops.some(({ op }) => !["view", "select", "compare"].includes(op))
	)
		playback(false);
	return trial.reply;
}
async function ask(q: string, operations?: Op[]) {
	if (!q.trim() || pending) return;
	notice();
	const owner = book;
	const session = book.session;
	const task = {
		text: q,
		version: session.revision,
		controller: new AbortController(),
	};
	const now = session.state;
	const auto = live && range("auto").checked;
	if (auto) range("auto").checked = false;
	const request: Request = {
		question: q,
		now,
		previous: session.previous,
		compared: session.comparing,
		priorQuestion: book.priorQuestion,
	};
	pending = task;
	historyView(true);
	options();
	let reply: string,
		save = false;
	const current = () =>
		pending === task && owner === book && task.version === session.revision;
	try {
		let proposal: Proposal;
		if (!live)
			proposal = {
				focus: "reason",
				ops: operations ?? local(q, now, session.comparing),
			};
		else {
			check(window.askExplain);
			const frozen = session.preview([{ op: "explain" }], false);
			const raw = await window.askExplain(
				JSON.stringify(auto ? { question: q } : request),
			);
			if (!current()) return;
			const data = JSON.parse(raw);
			if (data?.packet) {
				const result = await explorer.receive(q, data.packet, task.controller);
				if (!current()) return;
				pending = undefined;
				if ("message" in result) remember(q, result.message!, false);
				else {
					explore(true);
					if (result.animate) explorer.beginMotion();
				}
				return;
			}
			const { readLesson } = await import("./intent");
			if (!current()) return;
			const plan = readLesson(raw, auto ? undefined : frozen, q);
			if (plan.mode === "simulate") {
				const start = auto ? openStory(plan.topic).session : frozen;
				const draft = start.preview(plan.ops, auto);
				pending = undefined;
				remember(
					q,
					"仮定した場合　" + draft.answer(plan.ops.at(-1)!.op, plan.focus),
					false,
				);
				return;
			}
			proposal = plan;
		}
		const final = proposal.ops.at(-1)!.op;
		if (
			["clarify", "unsupported"].includes(final) ||
			(!auto && final === "explain")
		) {
			book.last = proposal.ops;
			reply = session.answer(final, proposal.focus);
			save = final === "explain";
		} else {
			reply = commitLesson(proposal, auto);
			save = true;
		}
	} catch (error) {
		if (pending !== task) return;
		book.last = [];
		reply =
			error instanceof Error && /^[ぁ-龯]/.test(error.message)
				? error.message
				: "回答を確認できませんでした。条件は変えずに残しました。もう一度お試しください。";
	} finally {
		if (pending === task) pending = undefined;
	}
	remember(q, reply, save);
}
async function openLocal(q: string) {
	if (pending) return;
	const task = {
		text: q,
		version: book.session.revision,
		controller: new AbortController(),
	};
	pending = task;
	historyView();
	try {
		if (task !== pending) return;
		const result = await explorer.receive(
			q,
			await localAnswer({ question: q, base: 0 }),
			task.controller,
		);
		if (pending !== task) return;
		pending = undefined;
		if ("message" in result) remember(q, result.message!, false);
		else {
			explore(true);
			if (result.animate) explorer.beginMotion();
		}
	} catch {
		if (task === pending) {
			pending = undefined;
			remember(q, "今の条件を保ちました。模型の操作をお試しください。", false);
		}
	}
}
function submit(q: string) {
	if (live) {
		if (exploring) explorer.submit(q);
		else void ask(q);
		return;
	}
	if (!exploring) {
		const lesson = lessonRequest(q);
		const ops =
			lesson?.topic === topic
				? lesson.ops
				: local(q, book.session.state, book.session.comparing);
		if (ops[0]?.op === "unsupported") void openLocal(q);
		else void ask(q, ops);
		return;
	}
	const matches = (Object.keys(experiments) as Topic[]).flatMap((target) => {
		if (target === "drive" && lessonRequest(q)?.topic !== "drive") return [];
		const domain = experiments[target];
		const ops = local(q, domain.initial());
		return ops.some((o) => Object.hasOwn(domain.commands, o.op))
			? [{ target, ops }]
			: [];
	});
	const match = matches.length === 1 && matches[0];
	explorer.submit(
		q,
		match
			? { topic: match.target, focus: "reason", ops: match.ops }
			: undefined,
	);
}
const form = document.querySelector("form")!;
form.onsubmit = (e) => {
	e.preventDefault();
	if (exploring && explorer.busy) {
		explorer.submit("");
		return;
	}
	if (pending) {
		discard();
		return;
	}
	const q = input.value.trim();
	if (q) {
		const selected = exploring && !live && example;
		setDraft("");
		if (selected) explorer.submit(q, selected);
		else submit(q);
	}
};
input.onkeydown = (e) => {
	if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
		e.preventDefault();
		if (pending) return;
		if (exploring && explorer.busy) {
			if (explorer.answering || !input.value.trim()) return;
			explorer.submit("");
		}
		form.requestSubmit();
	}
};
for (const b of modes)
	b.onclick = () => {
		mode = b.dataset.mode!;
		document.body.className = mode;
		if (exploring) {
			for (const b of modes) pressed(b, b.dataset.mode === mode);
			explorer.switchMode();
			return;
		}
		historyView(true);
		paint();
	};

for (const b of topics)
	b.onclick = async () => {
		const owner = stories;
		try {
			await prepareLessons();
		} catch {
			notice("実験を読み込めませんでした。");
			return;
		}
		if (owner !== stories) return;
		const next = b.dataset.topic as Topic;
		explore(false);
		if (next === topic) return;
		manual();
		switchBook(next);
		historyView(true);
		sync();
	};
for (const op of ["undo", "reset", "compare"] as const)
	button(op).onclick = () => action({ op });
button("play").onclick = () => action({ op: running ? "pause" : "play" });
button("adjust").onclick = () => {
	const open = panel.classList.toggle("adjusting");
	button("adjust").setAttribute("aria-expanded", String(open));
	button("adjust").textContent = open ? "閉じる" : "条件";
	el("rail").scrollTop = open ? el("rail").scrollHeight : 0;
};

button("json").onclick = () => {
	const s = book.session;
	document.querySelector("pre")!.textContent = JSON.stringify(
		{
			version: 1,
			revision: s.revision,
			ops: book.last,
			state: s.state,
			comparison: s.comparison,
		},
		null,
		2,
	);
	dialog.showModal();
};
button("close").onclick = () => dialog.close();
range("seek").oninput = () => {
	const t = Number(range("seek").value);
	manual();
	book.session.seek(t);
	book.last = [];
	update();
	historyView();
};
model.onclick = (e) => {
	const hit = targets.find(
		(t) => Math.hypot(t.x - e.offsetX, t.y - e.offsetY) < 20,
	);
	if (hit) action(hit.action);
};
// Keep the question view light. Only the interactive experiments use these drawings.
async function prepareLessons() {
	if (registry) return;
	const [lessons, panelControls, { setEarthSurface }] = await Promise.all([
		import("../../src/explain/registry"),
		import("./lesson-controls"),
		import("../../src/explain/views/sky"),
	]);
	if (registry) return;
	controls = panelControls;
	registry = lessons.registry;
	book = openStory(topic);
	const globeMap = el<HTMLImageElement>("globeMap");
	globeMap
		.decode()
		.then(() => {
			setEarthSurface(globeMap);
			if (topic === "sky" && !exploring) update();
		})
		.catch(() => notice("地球の地表を読み込めませんでした。"));
	controls.wire(action);
	new ResizeObserver(update).observe(model);
	playback(false);
}
for (const b of modes) pressed(b, b.dataset.mode === mode);
const entry = location.hash;
const scene =
	document.body.dataset.scene ??
	new URLSearchParams(entry.slice(1)).get("scene");
const question =
	!live && entry.startsWith("#ask?")
		? new URLSearchParams(entry.slice(5)).get("question")
		: null;
const lesson = question ? lessonRequest(question) : undefined;
if (question && lesson && lesson.topic !== "data") {
	topic = lesson.topic;
	void prepareLessons()
		.then(() => {
			showMode(false);
			return ask(question, lesson.ops);
		})
		.catch(() => notice("実験を読み込めませんでした。"));
} else if (
	location.protocol === "https:" ||
	document.body.dataset.explore ||
	scene ||
	entry === "#ask" ||
	entry.startsWith("#ask?")
) {
	showMode(true);
	if (question && lesson?.topic === "data") explorer.submit(question);
} else void prepareLessons().then(() => showMode(false));
if (scene) void explorer.library(undefined, scene);
if (!c)
	notice(
		"このブラウザーでは図を表示できません。計算結果と操作は利用できます。",
	);
