import { History, type Snapshot } from "./history";
import {
	check,
	guide,
	rulesFor,
	validate,
	type Mutation,
	type Op,
	type Focus,
} from "./protocol";

export type Timeline = {
	position: number;
	end: number;
	step: number;
	rate: number;
	loop: boolean;
	format: (position: number) => string;
};
export interface Domain<M extends object> {
	initial: () => M;
	commands: Record<string, Mutation<M>>;
	timeline: (m: M) => Timeline;
	at: (m: M, t: number, alignWith?: M) => M;
	context: (m: M) => string;
	describe: (m: M, focus: Focus) => string;
	summary: (m: M) => string;
	playText: (m: M) => string;
	unavailable: string;
	clarify: string;
	unsupported: string;
}
export class Session<M extends object> {
	private history: History<M>;
	private readonly rules;
	private version = 0;
	private lastDrag?: { group: symbol; key: string; version: number };
	constructor(readonly domain: Domain<M>) {
		this.history = new History(domain.initial());
		this.rules = rulesFor(domain.commands);
	}
	get revision() {
		return this.version;
	}
	get snapshot() {
		return this.history.current;
	}
	get state() {
		return this.snapshot.state;
	}
	get previous() {
		return this.snapshot.previous;
	}
	get comparing() {
		return this.snapshot.comparing;
	}
	get canUndo() {
		return this.history.canUndo;
	}
	get instructions() {
		return guide(this.rules);
	}
	get timeline() {
		return this.domain.timeline(this.state);
	}
	get comparison() {
		const m = this.previous;
		if (!this.comparing || !m) return undefined;
		return this.domain.at(
			m,
			Math.min(this.timeline.position, this.domain.timeline(m).end),
			this.state,
		);
	}
	get frames() {
		const a = this.comparison;
		return a ? [a, this.state] : [this.state];
	}
	restore(saved: Snapshot<M>) {
		this.history.restore(saved);
		this.version++;
	}
	/** Seeking updates the presentation without losing the fixed comparison parent. */
	seek(t: number, automatic = false) {
		check(
			Number.isFinite(t) && t >= 0 && t <= this.timeline.end,
			"再生位置が範囲外です。",
		);
		this.history.commit(this.domain.at(this.state, t), false, this.comparing);
		if (!automatic) this.version++;
	}
	advance(seconds: number) {
		const { position, end, rate, loop } = this.timeline;
		check(Number.isFinite(seconds) && seconds >= 0 && end > 0);
		const t = position + seconds * rate;
		this.seek(loop ? t % end : Math.min(end, t), true);
		return loop || t < end;
	}
	/** Only one undo is legal per proposal. Drafts never publish their checkpoints. */
	preview(ops: readonly Op[], fresh: boolean) {
		const draft = new Session(this.domain);
		if (!fresh) draft.history = this.history.fork();
		draft.apply(ops);
		return draft;
	}
	validate(ops: readonly Op[]) {
		validate(this.rules, ops);
	}
	/** A question asked without any context must start from the advertised defaults. */
	startNew(ops: readonly Op[], expected = this.version) {
		check(
			this.version === expected,
			"条件が変わったので回答を取り消しました。",
		);
		const fresh = new Session(this.domain);
		const last = fresh.apply(ops);
		if (last !== "unsupported" && last !== "clarify") {
			this.history.branch(fresh.snapshot);
			this.version++;
		}
		return last;
	}
	/** Validate the complete request before staging any mutations. */
	apply(ops: readonly Op[], expected = this.version, group?: symbol) {
		check(
			this.version === expected,
			"条件が変わったので回答を取り消しました。",
		);
		this.validate(ops);
		const last = ops.at(-1)!.op;
		let next = this.state;
		let changed = false;
		for (const { op, value } of ops) {
			const rule = Object.hasOwn(this.domain.commands, op)
				? this.domain.commands[op]
				: undefined;
			if (rule) {
				const candidate = rule.apply(next, value);
				if (candidate !== next && !rule.presentation) changed = true;
				next = candidate;
			}
			if (op === "reset") {
				next = this.domain.initial();
				changed = true;
			}
		}
		let comparing = changed ? false : this.comparing;
		if (last === "play") {
			const { end, position } = this.domain.timeline(next);
			check(end > 0, this.domain.unavailable);
			if (position >= end) next = this.domain.at(next, 0);
		}
		if (last === "compare") {
			check(changed || this.previous, "先に条件を一つ変えてみてください。");
			comparing = !comparing;
		}
		const drag = group && ops.length === 1 && changed;
		const merged =
			drag &&
			this.lastDrag?.group === group &&
			this.lastDrag.key === last &&
			this.lastDrag.version === this.version;
		if (last === "undo") this.history.undo();
		else if (next !== this.state || comparing !== this.comparing)
			this.history.commit(next, changed && !merged, comparing);
		this.lastDrag = drag
			? { group, key: last, version: this.version + 1 }
			: undefined;
		this.version++;
		return last;
	}
	answer(op: string, focus: Focus = "reason") {
		const d = this.domain,
			m = this.state;
		if (op === "clarify") return d.clarify;
		if (op === "unsupported") return d.unsupported;
		if (op === "pause") return "ここで一時停止しました。";
		if (op === "play") return d.playText(m);
		const before = this.comparison;
		if (before)
			return `変更前　${d.context(before)}\n${d.describe(before, "result")}\n\n現在　${d.context(m)}\n${d.describe(m, "result")}`;
		if (op === "compare") return "現在の条件だけを表示します。";
		return d.describe(m, focus);
	}
}
