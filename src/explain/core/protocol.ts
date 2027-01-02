export type Op = Readonly<{ op: string; value?: string | number }>;
const focuses = ["reason", "result", "hint", "steps"] as const;
export type Focus = (typeof focuses)[number];
export type Proposal = { ops: Op[]; focus: Focus; topic?: string };
export function check(
	ok: unknown,
	reason = "操作を読み取れませんでした。",
): asserts ok {
	if (!ok) throw new Error(reason);
}
function record(v: unknown): v is Record<string, unknown> {
	return v !== null && typeof v === "object" && !Array.isArray(v);
}
export function readProposal(
	raw: string,
	topics?: readonly string[],
): Proposal {
	check(
		typeof raw === "string" &&
			raw.length <= 4096 &&
			new TextEncoder().encode(raw).length <= 4096,
	);
	const p: unknown = JSON.parse(raw);
	check(
		record(p) &&
			Object.keys(p).every(
				(k) => k === "ops" || k === "focus" || (topics && k === "topic"),
			) &&
			Array.isArray(p.ops) &&
			p.ops.length > 0 &&
			p.ops.length <= 3,
	);
	const focus = focuses.find(
		(f) => f === (p.focus === undefined ? "reason" : p.focus),
	);
	check(focus);
	let keys = Object.keys(p).length;
	const ops = p.ops.map((it: unknown): Op => {
		check(
			record(it) &&
				Object.keys(it).every((k) => k === "op" || k === "value") &&
				typeof it.op === "string" &&
				/^[a-zA-Z]{1,24}$/.test(it.op),
		);
		keys += Object.keys(it).length;
		const { op, value } = it;
		if (value === undefined) return { op };
		check(
			(typeof value === "string" && value.length <= 32) ||
				(typeof value === "number" && Number.isFinite(value)),
		);
		return { op, value };
	});
	// A colon outside a JSON string always terminates one key. Detect repeated
	// keys, including those using escaped spellings, before admitting a proposal.
	let count = 0;
	for (const [token] of raw.matchAll(/"(?:[^"\\]|\\.)*"|:/g))
		if (token === ":") count++;
	check(count === keys);
	if (topics) {
		check(typeof p.topic === "string" && topics.includes(p.topic));
		return { focus, ops, topic: p.topic };
	}
	return { focus, ops };
}
type Placement = "alone" | "last" | "change";
type Value =
	{ min: number; max: number; step: number } | readonly string[] | null;
type Rule = { label: string; place: Placement; value: Value };
export type Mutation<M> = Rule & {
	apply: (m: M, x: Op["value"]) => M;
	presentation: boolean;
};
export function operations<M>() {
	return {
		number: (
			label: string,
			min: number,
			max: number,
			step: number,
			apply: (m: M, n: number) => M,
			presentation = false,
		): Mutation<M> => ({
			label,
			place: "change",
			value: { min, max, step },
			presentation,
			apply: (m, n) => apply(m, n as number),
		}),
		choice: <T extends string>(
			label: string,
			values: readonly T[],
			apply: (m: M, v: T) => M,
			presentation = false,
		): Mutation<M> => ({
			label,
			place: "change",
			value: values,
			presentation,
			apply: (m, v) => apply(m, v as T),
		}),
	};
}
const command = (label: string, place: Placement = "alone"): Rule => ({
	label,
	place,
	value: null,
});
const common = {
	undo: command("一つ戻す"),
	reset: command("初期化"),
	pause: command("停止"),
	explain: command("説明のみ"),
	clarify: command("対象が曖昧・確認が必要"),
	unsupported: command("対応外・否定・範囲外"),
	compare: command("比較の開始・終了", "last"),
	play: command("再生", "last"),
};
export function rulesFor<M>(specific: Record<string, Mutation<M>>) {
	const rules = new Map<string, Rule>(Object.entries(common));
	for (const [name, rule] of Object.entries(specific)) {
		check(!rules.has(name), "操作の名前が重複しています。");
		rules.set(name, rule);
	}
	return rules;
}
export function guide(rules: ReadonlyMap<string, Rule>) {
	return Array.from(rules, ([name, r]) => {
		const a = r.value;
		const argument = !a
			? "引数なし"
			: "min" in a
				? `valueは${a.min}〜${a.max}（刻み${a.step}）`
				: `valueは${a.join("/")}`;
		return [
			name,
			r.label,
			argument,
			r.place === "alone" ? "単独" : r.place === "last" ? "末尾のみ" : "変更",
		].join(" ");
	}).join("\n");
}
export function validate(rules: ReadonlyMap<string, Rule>, ops: readonly Op[]) {
	check(ops.length >= 1 && ops.length <= 3);
	const used = new Set<string>();
	for (const [i, it] of ops.entries()) {
		check(
			record(it) && Object.keys(it).every((k) => k === "op" || k === "value"),
		);
		const { op, value } = it;
		const rule = rules.get(op);
		check(rule && !used.has(op));
		used.add(op);
		check(
			rule.place === "alone"
				? ops.length === 1
				: rule.place === "last"
					? i === ops.length - 1
					: true,
			"操作の組み合わせを確認してください。",
		);
		const a = rule.value;
		if (!a) check(!Object.hasOwn(it, "value"));
		else if ("min" in a) {
			check(
				typeof value === "number" &&
					Number.isFinite(value) &&
					value >= a.min &&
					value <= a.max &&
					Math.abs(value / a.step - Math.round(value / a.step)) < 1e-8,
				`${rule.label}の範囲は ${a.min}〜${a.max}、刻みは ${a.step} です。`,
			);
		} else
			check(
				typeof value === "string" && a.includes(value),
				"対象を確認してください。",
			);
	}
}
