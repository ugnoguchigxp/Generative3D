import { validateLayout } from "./templates/recipes";
import { type Staging, validateStaging } from "./staging";
import { roomSpecs, validateHall, isHall } from "./templates/rooms";
import {
	courtAction,
	courtSpecs,
	validateCourt,
	vacant,
} from "./templates/court";
import { check, type Focus } from "./protocol";
import { deskItems, spec, stamp, valuesFor, type Key } from "./catalog";
import { trail, differences, type Sources } from "./evidence";
type Fields = Record<string, unknown>;
export type Element3D = {
	id: string;
	key: Key;
	version: string;
	values: Record<string, string | number>;
	from?: string;
	view?: string;
	place?: { on: string; nextTo?: string; side?: "left" | "right" };
};
type Step = { show: string[]; focus: Focus; highlight?: string[] };
export type Scene = {
	nodes: Element3D[];
	steps: Step[];
	sources: Sources;
	step: number;
	progress: number;
	selected?: string;
	viewTarget?: string;
	template?: string;
	staging?: Staging;
	motion?: ("pose" | "give" | "testify" | "evidence")[];
};
/** Local offsets from the registered shot. The fixed overview ignores these. */
export type CameraOffset = {
	yaw: number;
	pitch: number;
	x: number;
	y: number;
	zoom: number;
};
export type DocumentState = {
	scene: Scene;
	camera?: CameraOffset;
	/** Second camera on the same room. Like camera offsets, this stays local. */
	overview?: boolean;
	previous?: Scene;
	comparison?: Scene;
};
export type Scope = {
	base: number;
	choices: Key[];
	sources: Sources;
	connection?: { name: string; via: string[] };
};
export type Outcome =
	| { doc: DocumentState; animate: boolean; presentation?: boolean }
	| { message: string; options: string[] };
export function parse(raw: string, depth = 6) {
	check(
		typeof raw === "string" &&
			raw.length <= 4096 &&
			new TextEncoder().encode(raw).length <= 4096,
	);
	const result: unknown = JSON.parse(raw);
	let count = 0;
	function inspect(v: unknown, d = 1) {
		if (!v || typeof v !== "object") return;
		check(d <= depth);
		if (!Array.isArray(v)) count += Object.keys(object(v)).length;
		for (const sub of Object.values(v)) inspect(sub, d + 1);
	}
	inspect(result);
	check(
		count ===
			(raw.match(/"(?:[^"\\]|\\.)*"|:/g) ?? []).filter((x) => x === ":").length,
	);
	return object(result);
}
function object(x: unknown, allowed?: string): Fields {
	check(
		x !== null &&
			typeof x === "object" &&
			!Array.isArray(x) &&
			Object.keys(x).every(
				(k) =>
					!["constructor", "prototype", "__proto__"].includes(k) &&
					(!allowed || allowed.split(" ").includes(k)),
			),
	);
	return x as Fields;
}
function list(x: unknown, max: number) {
	check(Array.isArray(x) && x.length >= 1 && x.length <= max);
	return x as unknown[];
}
function name(x: unknown) {
	check(typeof x === "string" && /^[a-zA-Z][a-zA-Z0-9_-]{0,31}$/.test(x));
	return x;
}
export function findNode(s: Scene, id: string) {
	const node = s.nodes.find((n) => n.id === id);
	check(node, "指定された対象が見つかりません。");
	return node;
}
export function visible(s: Scene) {
	return s.steps[s.step]!.show.map((id) => findNode(s, id));
}
const distinct = (xs: string[]) => check(new Set(xs).size === xs.length);
function reference(s: Scene, x: unknown) {
	check(typeof x === "string");
	const [id, part, ...rest] = x.split(".");
	const n = findNode(s, name(id));
	check(
		!rest.length &&
			(!x.includes(".") || (!!part && spec(n.key).parts?.includes(part))),
	);
	return { n, part };
}
function placement(x: unknown) {
	const p = object(x, "on nextTo side");
	check(
		p.on === "desk.top" &&
			(p.nextTo === undefined
				? p.side === undefined
				: name(p.nextTo) && (p.side === "left" || p.side === "right")),
	);
	return p as Element3D["place"];
}
function node(x: unknown, scope: Scope, id?: string): Element3D {
	const data = object(x, (id ? "" : "id ") + "choice from values view place");
	check(
		typeof data.choice === "string" && /^c(?:[1-9]|1[0-2])$/.test(data.choice),
	);
	const key = scope.choices[Number(data.choice.slice(1)) - 1];
	check(key, "候補をもう一度検索してください。");
	const def = spec(key);
	check(
		def.role !== "lesson" &&
			!Object.hasOwn(courtSpecs, key) &&
			!Object.hasOwn(roomSpecs, key),
	);
	const values = valuesFor(
		key,
		data.values === undefined ? {} : object(data.values),
	);
	if (key === "ratio") {
		const args = object(data.values);
		check(
			typeof args.teeth === "number" && typeof args.others === "number",
			"駆動側と従動側の歯数を両方指定してください。",
		);
	}
	const view = data.view === undefined ? def.views?.[0] : name(data.view);
	if (data.from !== undefined) name(data.from);
	return {
		id: id ?? name(data.id),
		key,
		version: stamp(key),
		values,
		view,
		from: data.from as string | undefined,
		place: data.place === undefined ? undefined : placement(data.place),
	};
}
function step(x: unknown): Step {
	const it = object(x, "show focus highlight");
	const show = list(it.show, 12).map(name);
	distinct(show);
	check(["reason", "steps", "result", "hint"].includes(name(it.focus)));
	const highlight =
		it.highlight === undefined
			? undefined
			: typeof it.highlight === "string"
				? [it.highlight]
				: list(it.highlight, 3);
	if (highlight) {
		check(
			highlight.every((v): v is string => typeof v === "string"),
			"強調する対象は id.部位 で指定してください。",
		);
		distinct(highlight);
	}
	return {
		show,
		focus: it.focus as Focus,
		highlight: highlight as string[] | undefined,
	};
}
export function axis(n: Element3D, s: Scene) {
	return (
		spec(n.key).axis ??
		(n.from
			? findNode(s, n.from).key
			: deskItems.includes(n.key)
				? "desk"
				: n.key)
	);
}
export function is3D(n: Element3D) {
	return n.key === "pair" || ["prop", "stage"].includes(spec(n.key).role);
}
export function validateScene(s: Scene) {
	list(s.nodes, 12);
	list(s.steps, 8);
	check(
		Number.isInteger(s.step) &&
			s.steps[s.step] &&
			Number.isFinite(s.progress) &&
			s.progress >= 0 &&
			s.progress <= 1,
	);
	distinct(s.nodes.map((n) => name(n.id)));
	const court = s.nodes.some((n) => Object.hasOwn(courtSpecs, n.key));
	if (s.staging !== undefined) {
		check(court);
		validateStaging(s.staging);
	}
	const hall =
		isHall(s.template) || s.nodes.some((n) => Object.hasOwn(roomSpecs, n.key));
	if (hall) validateHall(s);
	else if (court) validateCourt(s, stamp);
	else validateLayout(s);
	if (s.viewTarget !== undefined)
		check(
			visible(s).some(
				(n) => n.id === s.viewTarget && deskItems.includes(n.key),
			),
		);
	if (s.motion)
		check(
			court &&
				Array.isArray(s.motion) &&
				s.motion.length <= 3 &&
				s.motion.every((k) =>
					["pose", "give", "testify", "evidence"].includes(k),
				),
		);
	if (s.selected) check(visible(s).some((n) => n.id === s.selected));
	for (const n of s.nodes) {
		const def = spec(n.key);
		check(
			n.version === stamp(n.key),
			"当時の記録です。対応する版を利用できません。",
		);
		check(
			def.views ? def.views.includes(n.view!) : n.view === undefined,
			"視点を確認してください。",
		);
		valuesFor(n.key, n.values);
		if (n.key === "route") {
			check(s.sources.links, "接続を「A-B B-C」のように入力してください。");
			trail(s.sources.links);
		}
		if (n.key === "delta") {
			check(
				s.sources.rows,
				"表の例「人参 100 120 円」のように入力してください。",
			);
			differences(s.sources.rows);
		}
		if (def.from) {
			const source = findNode(s, name(n.from));
			check(def.from.includes(source.key), "計算と表示の組が合いません。");
			if (n.key === "pair")
				check(
					[source.values.teeth, source.values.others].every(
						(v) => Number(v) >= 10 && Number(v) <= 48,
					),
					"この立体は10〜48枚歯に対応します。表だけで確認できます。",
				);
		} else check(n.from === undefined);
		if (n.place) {
			check(deskItems.includes(n.key));
			const seen = new Set([n.id]);
			for (let p = placement(n.place); p?.nextTo;) {
				const next = findNode(s, p.nextTo);
				check(
					!seen.has(next.id) && deskItems.includes(next.key),
					"置き場所の指定が循環しています。",
				);
				seen.add(next.id);
				p = next.place;
			}
		}
	}
	const used = new Set<string>();
	for (const st of s.steps) {
		step(st);
		const shown = st.show.map((id) => findNode(s, id));
		for (const v of shown) {
			used.add(v.id);
			if (v.from) used.add(v.from);
			if (v.place?.nextTo) check(st.show.includes(v.place.nextTo));
			check(spec(v.key).role !== "calc");
		}
		for (const target of st.highlight ?? []) {
			const { n, part } = reference(s, target);
			check(st.show.includes(n.id));
			if (part === "ear")
				check(n.values.ear !== "none", "外した取っ手は強調できません。");
		}
		if (shown.some(is3D)) {
			if (
				shown.length === 2 &&
				shown.some((n) => n.key === "pair") &&
				shown.some((n) => n.key === "table") &&
				shown[0]!.from === shown[1]!.from
			)
				continue;
			check(shown.every(is3D), "表と立体は別の手順に分けてください。");
			const types = shown.map((n) => n.key);
			if (court || hall) continue;
			if (types.includes("flight") || types.includes("airliner"))
				check(
					types.length === 2 &&
						types.includes("flight") &&
						types.includes("airliner"),
					"機体と飛行の舞台が必要です。",
				);
			else if (types.length > 1)
				check(
					types.every((k) => deskItems.includes(k)),
					"同じ場面に配置できません。",
				);
		} else if (shown.length > 1)
			check(
				shown.every((n) => n.from && n.from === shown[0]!.from) &&
					shown.length === 2,
			);
	}
	check(
		s.nodes.every((n) => used.has(n.id)),
		"使われていない項目があります。",
	);
}
const missing = {
	data: "項目・前の値・今の値・単位を、例「人参 100 120 円」のように入力してください。",
	connections:
		"どの地点がつながっていますか？ 「玄関-教室 教室-図書室」のように入力してください。",
	places: "地点名と接続を指定してください。",
	teeth: "駆動側と従動側の歯数を、例「12枚と24枚」のように指定してください。",
	target: "操作したい対象を名前で指定してください。",
};
export const unavailable = {
	collision:
		"衝突や干渉を判定する計算がありません。開閉の様子だけを確認できます。",
	flow: "流量・容量や液体の動きを計算できません。",
	arrival: "列車の運行・到着の情報や動作は未対応です。",
	weather: "気象データや気温の予測には対応していません。",
	other: "この質問に必要な計算や素材は未対応です。",
	season: "この舞台には季節を変える設定がありません。",
	negation: "変更せずに残しました。",
};
function clarify(p: Fields, s?: Scene) {
	object(p, "kind version reason choices fields");
	if (p.reason === "missing-input") {
		check(!p.choices);
		const options = list(p.fields, 3).map((k) => {
			check(Object.hasOwn(missing, name(k)));
			return missing[k as keyof typeof missing];
		});
		return { message: options.join(" "), options: [] };
	}
	check(p.reason === "ambiguous-target" && s && !p.fields);
	const ids = list(p.choices, 12).map(name);
	distinct(ids);
	const options = ids.map((id) => {
		const n = findNode(s, id);
		return spec(n.key).title + " (" + id + ")";
	});
	return { message: "どの対象ですか？ " + options.join("、"), options };
}
function invoke(
	s: Scene,
	n: Element3D,
	part: string | undefined,
	op: unknown,
	connection: Scope["connection"],
) {
	if (n.key === "courtroom" || n.key === "caseFile") {
		check(!part);
		return courtAction(s, n, object(op), stamp);
	}
	const args = object(op, "op name via");
	if (n.key === "route" && args.op === "addPlace") {
		const dest = args.name;
		check(typeof dest === "string" && connection && connection.name === dest);
		const links = s.sources.links!,
			old = trail(links).nodes;
		check(!old.includes(dest));
		const via = list(args.via, 12);
		check(
			new Set(via).size === via.length &&
				JSON.stringify(via) === JSON.stringify(connection.via),
		);
		for (const x of via) {
			check(
				typeof x === "string" && old.includes(x),
				"追加する地点と接続先を指定してください。",
			);
			links.push([dest, x]);
		}
		return false;
	}
	object(args, "op");
	const opening = spec(n.key).opening;
	check(
		opening &&
			part === (opening.viaPart ? opening.part : undefined) &&
			(args.op === "open" || args.op === "close"),
	);
	n.values.open = args.op === "open" ? "yes" : "no";
	return true;
}
function edit(s: Scene, change: unknown, scope: Scope, reserved: Set<string>) {
	const c = object(change, "target add remove set replace place view invoke");
	if (s.nodes[0]?.key === "courtroom" || isHall(s.template))
		check(!("add" in c || "remove" in c || "replace" in c || "place" in c));
	if ("add" in c || "remove" in c || "replace" in c || "place" in c)
		delete s.template;
	if ("add" in c) {
		object(c, "add");
		const added = node(c.add, scope);
		check(
			!reserved.has(added.id),
			"追加する対象には新しい ID を指定してください。",
		);
		reserved.add(added.id);
		s.nodes.push(added);
		s.steps[s.step]!.show.push(added.id);
		return false;
	}
	const { n, part } = reference(s, c.target);
	if (c.invoke !== undefined) {
		object(c, "target invoke");
		return invoke(s, n, part, c.invoke, scope.connection);
	}
	check(!part && Object.keys(c).length === 2);
	if ((c.remove === true || c.replace !== undefined) && s.viewTarget === n.id)
		delete s.viewTarget;
	if (c.remove === true) {
		s.nodes = s.nodes.filter((v) => v !== n);
		for (const st of s.steps) st.show = st.show.filter((id) => id !== n.id);
		if (s.selected === n.id) delete s.selected;
	} else if (c.replace !== undefined) {
		s.nodes[s.nodes.indexOf(n)] = node(c.replace, scope, n.id);
	} else if (c.view !== undefined) {
		n.view = name(c.view);
		if (
			(isHall(s.template) || deskItems.includes(n.key)) &&
			visible(s).includes(n)
		)
			s.selected = n.id;
	} else if (c.place !== undefined) n.place = placement(c.place);
	else {
		check(n.key !== "caseFile");
		const patch = object(c.set);
		if (n.key === "visitor" && n.values.seat !== patch.seat)
			check(
				typeof patch.seat === "string" && vacant(s).includes(patch.seat),
				"空席を指定してください。",
			);
		check(Object.keys(patch).length > 0);
		n.values = valuesFor(n.key, { ...n.values, ...patch });
	}
	return false;
}
function canCompare(a: Scene, b: Scene) {
	const first = (s: Scene) => axis(visible(s)[0]!, s);
	return (
		first(a) === first(b) && visible(a).some(is3D) === visible(b).some(is3D)
	);
}
function comparable(a: Scene, b: Scene) {
	check(canCompare(a, b), "同じ条件で比べられる二つの状態が必要です。");
}
/** The toolbar can show a second camera on a room or a comparable earlier state. */
export function comparisonMode({
	scene,
	previous,
	comparison,
	camera,
}: DocumentState) {
	if (comparison) return "previous";
	const room = scene.nodes[0]!;
	if (room.key === "courtroom" || isHall(scene.template)) {
		const view =
			scene.nodes.find((n) => n.id === scene.selected)?.view ?? room.view;
		const adjusted =
			camera &&
			(camera.zoom !== 1 || camera.yaw || camera.pitch || camera.x || camera.y);
		return view !== "wide" || adjusted ? "overview" : undefined;
	}
	return previous && canCompare(previous, scene) ? "previous" : undefined;
}
/** A detached candidate. No state or history is modified until all targets and the first view are ready. */
export function propose(
	raw: string,
	scope: Scope,
	current?: DocumentState,
): Outcome {
	const p = parse(raw);
	check(p.version === 1 && scope.choices.length <= 12);
	distinct(scope.choices);
	if (p.kind === "clarify") return clarify(p, current?.scene);
	if (p.kind === "unsupported") {
		object(p, "kind version reason capability");
		check(
			(p.reason === "missing-calculation" || p.reason === "unavailable") &&
				Object.hasOwn(unavailable, name(p.capability)),
		);
		return {
			message: unavailable[p.capability as keyof typeof unavailable],
			options: [],
		};
	}
	if (scope.sources.incomplete)
		return { message: missing[scope.sources.incomplete], options: [] };
	if (p.kind === "compose") {
		object(p, "kind version nodes steps compare");
		const s: Scene = {
			nodes: list(p.nodes, 12).map((x) => node(x, scope)),
			steps: list(p.steps, 8).map(step),
			step: 0,
			progress: 1,
			sources: structuredClone(scope.sources),
		};
		validateScene(s);
		if (p.compare !== undefined) {
			check(p.compare === true && s.steps.length === 2);
			const second = { ...s, step: 1 };
			comparable(s, second);
			return {
				doc: { scene: second, comparison: s, previous: s },
				animate: false,
			};
		}
		return { doc: { scene: s }, animate: false };
	}
	object(p, "kind version base changes");
	check(
		p.kind === "edit" && current && p.base === scope.base,
		"条件が変わったため反映しませんでした。",
	);
	const scene = structuredClone(current.scene);
	const edits = list(p.changes, 3);
	const reserved = new Set(scene.nodes.map((n) => n.id));
	const original = JSON.stringify(scene);
	let snapshot = original;
	let animate = false,
		changed = false,
		compare: unknown;
	for (const [i, it] of edits.entries()) {
		const c = object(it);
		if ("compare" in c) {
			object(c, "compare");
			check(
				i === edits.length - 1 &&
					(c.compare === "previous" || c.compare === "off"),
			);
			compare = c.compare;
		} else {
			const motion = edit(scene, c, scope, reserved);
			const next = JSON.stringify(scene);
			if (next !== snapshot && !("view" in c)) {
				changed = true;
				animate ||= motion;
			}
			snapshot = next;
		}
	}
	if (snapshot === original) changed = animate = false;
	const presenting = animate && scene.nodes[0]?.key === "courtroom";
	if (changed && scene.staging?.shots.length)
		scene.staging = { ...scene.staging, events: [], shots: [] };
	if (presenting) check(edits.length === 1);
	else if (changed && scene.nodes[0]?.key === "courtroom") {
		if (scene.nodes[0].view === "follow") scene.nodes[0].view = "wide";
		const before = current.scene;
		const motion: NonNullable<Scene["motion"]> = [];
		if (
			findNode(before, "witness").values.pose !==
			findNode(scene, "witness").values.pose
		)
			motion.push("pose");
		if (
			findNode(before, "paper").values.owner !==
			findNode(scene, "paper").values.owner
		)
			motion.push("give");
		if (
			scene.nodes[0].values.speaker === "witness" &&
			before.nodes[0]!.values.speaker !== "witness"
		)
			motion.push("testify");
		scene.motion = motion;
		animate = !!motion.length;
	}
	if (changed) scene.progress = animate ? 0 : 1;
	validateScene(scene);
	const previous = changed ? current.scene : current.previous;
	let comparison = changed ? undefined : current.comparison;
	if (animate && current.comparison) {
		const original = visible(current.comparison)[0]!,
			opening = visible(scene)[0]!;
		if (
			spec(opening.key).axis === "lift" &&
			spec(original.key).axis === "lift"
		) {
			comparison = structuredClone(current.comparison);
			visible(comparison)[0]!.values.open = opening.values.open!;
			validateScene(comparison);
		}
	}
	if (compare === "off") comparison = undefined;
	if (compare === "previous") {
		check(previous, "先に条件を変えてください。");
		comparable(previous, scene);
		comparison = previous;
	}
	const doc: DocumentState = { scene, comparison, previous };
	if (
		current.camera &&
		!presenting &&
		!edits.some((c) => "view" in object(c) || "replace" in object(c))
	)
		doc.camera = current.camera;
	if (
		current.overview &&
		compare !== "off" &&
		comparisonMode(doc) === "overview"
	)
		doc.overview = true;
	if (
		snapshot === original &&
		doc.camera === current.camera &&
		!!doc.overview === !!current.overview &&
		JSON.stringify(comparison) === JSON.stringify(current.comparison)
	)
		return { message: "すでに指定された状態です。", options: [] };
	return { doc, animate, presentation: !changed };
}
export class Timeline {
	revision = 0;
	current?: DocumentState;
	private undoStack: DocumentState[] = [];
	get before() {
		return this.undoStack.at(-1);
	}
	commit(
		next: DocumentState,
		base: number,
		mode: "edit" | "undo" | "position" | "frame" = "edit",
	) {
		check(base === this.revision, "条件が変わったため反映しませんでした。");
		validateScene(next.scene);
		if (next.comparison) {
			validateScene(next.comparison);
			comparable(next.scene, next.comparison);
		}
		if (mode === "undo") {
			check(next === this.before);
			this.undoStack.pop();
		}
		if (mode === "edit" && this.current) {
			this.undoStack.push(this.current);
			if (this.undoStack.length > 64) this.undoStack.shift();
		}
		this.current = next;
		if (mode !== "frame") this.revision++;
	}
}
