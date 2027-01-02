import { check } from "./protocol";
/** An opaque in-memory checkpoint. Only its own session can reopen it. */
export type Snapshot<M> = Readonly<{
	state: M;
	previous?: M;
	comparing: boolean;
}>;
export class History<M extends object> {
	private readonly issued = new WeakSet<Snapshot<M>>();
	private readonly stack: Snapshot<M>[] = [];
	private head: Snapshot<M>;
	constructor(initial: M) {
		this.head = this.create(initial, undefined, false);
	}
	private create(state: M, previous: M | undefined, comparing: boolean) {
		const entry = Object.freeze({
			state: Object.freeze(state),
			previous,
			comparing,
		});
		this.issued.add(entry);
		return entry;
	}
	fork() {
		const copy = new History(structuredClone(this.head.state));
		const snapshot = (s: Snapshot<M>) =>
			copy.create(
				structuredClone(s.state),
				structuredClone(s.previous),
				s.comparing,
			);
		copy.head = snapshot(this.head);
		const parent = this.stack.at(-1);
		if (parent) copy.stack.push(snapshot(parent));
		return copy;
	}
	get current() {
		return this.head;
	}
	get canUndo() {
		return !!this.stack.length;
	}
	private push(next: Snapshot<M>) {
		this.stack.push(this.head);
		if (this.stack.length > 64) this.stack.shift();
		this.head = next;
	}
	commit(state: M, changed: boolean, comparing: boolean) {
		const entry = this.create(
			state,
			changed ? this.head.state : this.head.previous,
			comparing,
		);
		if (changed) this.push(entry);
		else this.head = entry;
	}
	restore(snapshot: Snapshot<M>) {
		check(this.issued.has(snapshot), "この模型の履歴を選んでください。");
		this.push(snapshot);
	}
	branch({ state, previous, comparing }: Snapshot<M>) {
		this.push(this.create(state, previous, comparing));
	}
	undo() {
		const parent = this.stack.pop();
		check(parent, "まだ変更していません。");
		this.head = parent;
	}
}
