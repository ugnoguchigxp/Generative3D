/**
 * Reads a formula of a work in JSON (docs/film-json.md): what stands behind a "=", in a condition, or where names are
 * given. It tells which names are taken from outside and which are made. It knows sums, calls, data and arrow
 * functions, and nothing that has steps of its own: those are told in JSON.
 */
export type Names = { uses: Set<string>; binds: string[] };

const word = /[\p{ID_Start}$_][\p{ID_Continue}$\u200c\u200d]*/uy;
const number =
	/0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d+)?n?/y;
const quoted = /"(?:[^"\\\n]|\\[^])*"|'(?:[^'\\\n]|\\[^])*'/y;
const pattern = /\/(?:[^/\\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[a-z]*/y;
const space = /\s*/y;
const comment = /\/[/*]/y;
const sign =
	/>>>=|\.\.\.|===|!==|\*\*=|<<=|>>=|>>>|&&=|\|\|=|\?\?=|=>|==|!=|<=|>=|&&|\|\||\?\?|\?\.(?!\d)|\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<|>>|\*\*|[-+*/%<>=!~&|^?:,.()[\]{}]/y;

/** How closely each binds, the loosest first. */
const binary = new Map(
	[
		["??"],
		["||"],
		["&&"],
		["|"],
		["^"],
		["&"],
		["==", "!=", "===", "!=="],
		["<", ">", "<=", ">=", "in", "instanceof"],
		["<<", ">>", ">>>"],
		["+", "-"],
		["*", "/", "%"],
		["**"],
	].flatMap((signs, i) => signs.map((it) => [it, i + 1] as const)),
);
const sets = /^(?:[-+*/%&|^]|\*\*|<<|>>>?|&&|\|\||\?\?)?=$/;
const before = new Set(["!", "~", "+", "-", "++", "--"]);
const beforeInWords = new Set(["typeof", "void", "await", "delete"]);
const values = new Set(["true", "false", "null"]);
const dated = /Date(?=\(\s*(?!\.\.\.)[^)\s])/y;
/** They have a meaning of their own in the program, and none here. */
const kept = new Set(
	"break case catch class const continue debugger default do else enum export extends finally for function if import let return static switch throw try var while with yield".split(
		" ",
	),
);
/** Through these a formula would come to what lies behind its data. */
const closed = new Set(["constructor", "prototype", "__proto__"]);
/** What else is not to be had of a name: chance, and the page around the picture. */
const without: Record<string, (part: string) => boolean> = {
	Math: (part) => part === "random",
	document: (part) => part !== "createElement",
};

class Reader {
	at = 0;
	uses = new Set<string>();
	/** The names made in it, those of the innermost function last. */
	own: Set<string>[] = [new Set()];
	constructor(readonly text: string) {
		this.skip();
	}
	wrong(why: string): never {
		throw new Error(
			`${why}（${this.at + 1}文字目、「${this.text.slice(this.at, this.at + 24)}」の前）`,
		);
	}
	eat(what: RegExp) {
		what.lastIndex = this.at;
		const [found] = what.exec(this.text) ?? [];
		if (found === undefined) return undefined;
		this.at += found.length;
		return found;
	}
	skip() {
		this.eat(space);
		if (this.see(comment))
			this.wrong("式にことばは書けません。note に書いてください");
	}
	see(what: RegExp) {
		what.lastIndex = this.at;
		return what.exec(this.text)?.[0];
	}
	take(what: string) {
		if (this.see(sign) !== what) return false;
		this.at += what.length;
		this.skip();
		return true;
	}
	need(what: string) {
		if (!this.take(what)) this.wrong(`「${what}」がありません`);
	}
	takeWord(what: string) {
		if (this.see(word) !== what) return false;
		this.at += what.length;
		this.skip();
		return true;
	}
	name() {
		const found = this.eat(word);
		if (found === undefined) this.wrong("名前がありません");
		this.skip();
		return found;
	}
	use(name: string) {
		if (!this.own.some((it) => it.has(name))) this.uses.add(name);
	}
	/** Goes back to where it was if `read` finds something else. */
	attempt<T>(read: () => T) {
		const [at, uses, depth] = [this.at, new Set(this.uses), this.own.length];
		try {
			return read();
		} catch {
			[this.at, this.uses, this.own.length] = [at, uses, depth];
			return undefined;
		}
	}
	list(end: string, one: () => void) {
		while (!this.take(end)) {
			one();
			if (!this.take(",")) return this.need(end);
		}
	}

	/** `name`, `[a, , b = 1]`, `{ a, b: c, ...rest }`: gives the names made. */
	made(): string[] {
		const names: string[] = [];
		if (this.take("["))
			this.list("]", () => {
				if (this.see(sign) === ",") return;
				names.push(...this.either());
			});
		else if (this.take("{"))
			this.list("}", () => {
				if (this.take("...")) return void names.push(this.fresh());
				const key = this.key();
				if (this.take(":")) names.push(...this.either());
				else {
					if (key === undefined) this.wrong("名前がありません");
					this.own.at(-1)!.add(key);
					names.push(key);
					if (this.take("=")) this.one();
				}
			});
		else names.push(this.fresh());
		return names;
	}
	fresh() {
		const name = this.name();
		if (kept.has(name) || values.has(name))
			this.wrong(`「${name}」は名前に使えません`);
		// (What stands after it may speak of it: `(wide, high = wide)`.)
		this.own.at(-1)!.add(name);
		return name;
	}
	/** One that may be the rest, or have a value for when it is not given. */
	either() {
		if (this.take("...")) return this.made();
		const names = this.made();
		if (this.take("=")) this.one();
		return names;
	}
	/** The key of data or of a pattern; none told where it is worked out. */
	key() {
		if (this.take("[")) {
			this.one();
			this.need("]");
			return undefined;
		}
		const plain = this.see(word);
		if (plain !== undefined) return this.name();
		if (this.eat(quoted) === undefined && this.eat(number) === undefined)
			this.wrong("項目の名前がありません");
		this.skip();
		return undefined;
	}

	arrow() {
		return this.attempt(() => {
			this.own.push(new Set());
			if (this.see(word) === "async") {
				this.name();
				if (this.see(sign) !== "(" && this.see(word) === undefined)
					this.wrong("");
			}
			if (this.take("(")) this.list(")", () => void this.either());
			else this.fresh();
			this.need("=>");
			return true;
		});
	}
	one(): void {
		if (this.arrow()) {
			// (Nothing is to be done: the one body that is not a value.)
			if (this.take("{")) this.need("}");
			else this.one();
			this.own.pop();
			return;
		}
		if (this.takeWord("yield")) {
			const next = this.text[this.at];
			if (!this.take("*") && (next === undefined || ")],}".includes(next)))
				return;
			return this.one();
		}
		this.choice();
		const found = this.see(sign);
		if (found && sets.test(found)) {
			this.take(found);
			this.one();
		}
	}
	choice() {
		this.sum(0);
		if (!this.take("?")) return;
		this.one();
		this.need(":");
		this.one();
	}
	sum(least: number) {
		this.unary();
		for (;;) {
			const found = this.see(sign) ?? this.see(word) ?? "";
			const close = binary.get(found);
			if (close === undefined || close <= least) return;
			this.at += found.length;
			this.skip();
			this.sum(found === "**" ? close - 1 : close);
		}
	}
	unary(): void {
		const found = this.see(sign);
		if (found && before.has(found)) {
			this.take(found);
			return this.unary();
		}
		const said = this.see(word);
		if (said && beforeInWords.has(said)) {
			this.takeWord(said);
			return this.unary();
		}
		this.whole();
		if (!this.take("++")) this.take("--");
	}
	/** A value with all that is asked of it: `a.b[c](d)`. */
	whole(called = true) {
		const root = this.see(word) ?? "";
		const start = this.at + root.length;
		if (this.takeWord("new")) {
			// (A day that is written down is the same each time; one without a date would be now.)
			if (this.eat(dated) === undefined) this.whole(false);
			if (this.take("(")) this.list(")", () => this.item());
		} else this.plain();
		for (;;)
			if (this.at === start && this.take("."))
				this.part(root); // (The next is `?.(`, `?.[` or `?.name`.)
			else if (this.take(".")) this.part();
			else if (called && this.take("?.")) {
				const next = this.see(sign);
				if (next !== "(" && next !== "[") this.part();
			} else if (this.take("[")) {
				this.all();
				this.need("]");
			} else if (called && this.take("(")) this.list(")", () => this.item());
			else return;
	}
	part(of = "") {
		const name = this.name();
		if (closed.has(name) || (Object.hasOwn(without, of) && without[of]!(name)))
			this.wrong(`「${of && `${of}.`}${name}」は使えません`);
	}
	item() {
		this.take("...");
		this.one();
	}
	all() {
		do this.one();
		while (this.take(","));
	}
	plain() {
		if (this.eat(number) !== undefined || this.eat(quoted) !== undefined)
			return this.skip();
		if (this.text[this.at] === "`") return this.template();
		if (this.text[this.at] === "/" && this.eat(pattern) !== undefined)
			return this.skip();
		if (this.take("(")) {
			this.all();
			return this.need(")");
		}
		if (this.take("["))
			return this.list("]", () => {
				if (this.see(sign) !== ",") this.item();
			});
		if (this.take("{"))
			return this.list("}", () => {
				if (this.take("...")) return this.one();
				const key = this.key();
				if (this.take(":")) return this.one();
				if (key === undefined) this.wrong("「:」がありません");
				if (this.see(sign) === "(")
					this.wrong("手順のある関数は、式ではなく $fn に書きます");
				this.use(key);
			});
		const name = this.see(word);
		if (name === undefined) this.wrong("値がありません");
		if (kept.has(name)) this.wrong(`「${name}」は式に書けません`);
		this.name();
		if (!values.has(name)) this.use(name);
	}
	template() {
		this.at++;
		for (;;) {
			const next = this.text[this.at];
			if (next === undefined) this.wrong("「`」が閉じていません");
			if (next === "\\") this.at += 2;
			else if (next === "`") {
				this.at++;
				return this.skip();
			} else if (next === "$" && this.text[this.at + 1] === "{") {
				this.at += 2;
				this.skip();
				this.all();
				if (this.text[this.at] !== "}") this.wrong("「}」がありません");
				this.at++;
			} else this.at++;
		}
	}
	end() {
		if (this.at < this.text.length) this.wrong("ここで式が終わるはずです");
	}
}

/** The names of a value: `size * Math.sin(t)`. */
export function valueOf(text: string): Names {
	const it = new Reader(text);
	it.all();
	it.end();
	return { uses: it.uses, binds: [] };
}
/** The names that are made: `{ box, mesh }`, `[x, y = 0]`. */
export function madeIn(text: string): Names {
	const it = new Reader(text);
	const binds = it.either();
	it.end();
	return { uses: it.uses, binds };
}
/** The names of the head of a loop: `let i = 0, j = n`, or a value. */
export function headOf(text: string): Names {
	const it = new Reader(text);
	const binds: string[] = [];
	if (it.takeWord("let"))
		do binds.push(...it.either());
		while (it.take(","));
	else it.all();
	it.end();
	return { uses: it.uses, binds };
}
