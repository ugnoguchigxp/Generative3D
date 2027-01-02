/**
 * Makes a program of a part in JSON. The JSON says all that is done, so it is written out one to one: what is drawn is
 * as fast as if it had been written by hand. Names that nobody made are told here, before anything is drawn.
 */
import type { Part, Step, Value } from "./form";
import { placeOf } from "./form";
import { headOf, madeIn, valueOf, type Names } from "./formula";

/** What a formula has without having read it. No net, no store, no clock and no chance: a frame is the same each time. */
const known = new Set(
	`undefined Infinity NaN Math Number String Boolean Object Array Map Set WeakMap WeakSet JSON Promise Symbol
	Error TypeError RangeError ArrayBuffer DataView Float32Array Float64Array Int8Array Int16Array Int32Array
	Uint8Array Uint8ClampedArray Uint16Array Uint32Array URL
	document Path2D Image ImageData DOMMatrix OffscreenCanvas createImageBitmap setTimeout`.split(
		/\s+/,
	),
);
type Told = { [key: string]: any };
const plain = /^[A-Za-z_$][\w$]*$/;
const keyOf = (key: string) => (plain.test(key) ? key : JSON.stringify(key));

/** The names that a text makes; none where it cannot be read, which is told where it is written out. */
const bindsOf = (text: string) => {
	try {
		return madeIn(text).binds;
	} catch {
		return [];
	}
};

class Writer {
	faults: string[] = [];
	path: PropertyKey[] = [];
	scopes: Set<string>[] = [new Set(known)];

	/** Goes on inside `key`, and comes back. */
	in<T>(key: PropertyKey, go: () => T): T {
		this.path.push(key);
		try {
			return go();
		} finally {
			this.path.pop();
		}
	}
	/** With names of their own, such as those that a function is given. */
	with<T>(names: Iterable<string>, go: () => T): T {
		this.scopes.push(new Set(names));
		try {
			return go();
		} finally {
			this.scopes.pop();
		}
	}
	fault(why: string) {
		this.faults.push(`${placeOf(this.path)}：${why}`);
	}
	/** Reads names out of a text; a fault in it is told with its place. */
	read(text: string, how: (text: string) => Names): string[] {
		try {
			const { uses, binds } = how(text);
			for (const name of uses)
				if (!this.scopes.some((it) => it.has(name)))
					this.fault(`「${name}」という名前がありません（${text}）`);
			return binds;
		} catch (error) {
			this.fault((error as Error).message);
			return [];
		}
	}
	formula(text: string) {
		this.read(text, valueOf);
		return text;
	}
	/** The names that a function is given: a later one may speak of those before it. */
	made(texts: readonly string[], key: string) {
		const names: string[] = [];
		for (const [i, text] of texts.entries())
			this.in(key, () =>
				this.in(i, () =>
					names.push(...this.with(names, () => this.read(text, madeIn))),
				),
			);
		return names;
	}

	value(it: Value): string {
		if (it === null || typeof it === "boolean") return String(it);
		if (typeof it === "number")
			return Object.is(it, -0) ? "-0" : it < 0 ? `(${it})` : String(it);
		if (typeof it === "string") {
			if (it.startsWith("=...")) return `...(${this.formula(it.slice(4))})`;
			if (it.startsWith("=")) return `(${this.formula(it.slice(1))})`;
			return JSON.stringify(it.startsWith("'") ? it.slice(1) : it);
		}
		if (Array.isArray(it)) return `[${this.all(it)}]`;
		return this.form(it) ?? this.data(it);
	}
	all(list: readonly Value[], from = 0) {
		return list.map((it, i) => this.in(i + from, () => this.value(it))).join();
	}
	/** A part of a form: `then` of an `$if`. */
	of(it: Told, key: string) {
		return this.in(key, () => this.value(it[key]));
	}
	/** A condition: a formula, with its "=" or without it, or a value. */
	when(it: Told, key: string) {
		return this.in(key, () =>
			typeof it[key] === "string"
				? this.formula(it[key].replace(/^=/, ""))
				: this.value(it[key]),
		);
	}
	call([head, ...given]: Value[]) {
		const waits = (head as string).startsWith("await ");
		const name = (head as string).replace(/^await /, "");
		this.in(0, () => this.formula(name.replace(/\?\.$/, "")));
		const text = `${name}(${this.all(given, 1)})`;
		return waits ? `(await ${text})` : text;
	}
	data(it: { [key: string]: Value }) {
		const items = Object.entries(it).map(([key, item]) =>
			this.in(key, () => {
				if (/^\.\.\.\d*$/.test(key)) return `...${this.value(item)}`;
				// (Only a function is a method: other data may have a key of that name.)
				const { getter, method } = (
					/^\$(?:fn|async|gen)$/.test(Object.keys(item ?? {})[0] ?? "")
						? item
						: {}
				) as Told;
				if (getter === true) return `get ${keyOf(key)}${this.value(item)}`;
				if (method !== true) return `${keyOf(key)}: ${this.value(item)}`;
				const [, sort = "", rest] = /^(async |\*)?([^]*)$/.exec(
					this.value(item),
				)!;
				return `${sort}${keyOf(key)}${rest}`;
			}),
		);
		return `({${items.join()}})`;
	}
	form(it: Told): string | undefined {
		const key = Object.keys(it).find((name) => name.startsWith("$"));
		switch (key) {
			case undefined:
				return undefined;
			case "$asset":
				// (Written out as it is looked for: scripts/film/neighbours.ts.)
				return `new URL(${it.$asset.startsWith("=") ? this.of(it, key) : JSON.stringify(it.$asset)}, import.meta.url)`;
			case "$...":
				return `...${this.of(it, key)}`;
			case "$":
				return this.in(key, () => this.call(it.$));
			case "$then":
				return this.in(key, () => {
					const [of, ...links] = it.$then as [Value, ...(string | Value[])[]];
					const first = this.in(0, () => this.value(of));
					return `(${first})${links.map((link, i) => this.in(i + 1, () => this.link(link))).join("")}`;
				});
			case "$run":
				return `(${this.of(it, key)})(${this.in("with", () => this.all(it.with))})`;
			case "$if":
				return `((${this.when(it, key)}) ? ${this.of(it, "then")} : ${this.of(it, "else")})`;
			case "$await":
				return `(await ${this.of(it, key)})`;
			case "$set":
				this.in(key, () => this.formula(it.$set));
				return `(${it.$set} ${it.by} ${this.of(it, "is")})`;
			case "$fn":
				return this.function(it, key, "");
			case "$async":
				return this.function(it, key, "async ");
			case "$gen":
				return this.function(it, key, "*");
		}
		const sign = key.slice(1);
		const sides = it[key] as Value[];
		return this.in(key, () => {
			const said = sides.map((side, i) => this.in(i, () => this.value(side)));
			return said.length === 1
				? `(${sign} ${said[0]})`
				: `(${said.join(` ${sign} `)})`;
		});
	}
	/** `.name`, `[0]`, or a call such as `[".map", …]`. */
	link(link: string | Value[]) {
		const [head, ...given] = Array.isArray(link) ? link : [link];
		// (A value stands before it: here any does.)
		this.formula(`Object${head as string}`);
		return Array.isArray(link)
			? `${head as string}(${this.all(given, 1)})`
			: link;
	}
	function(it: Told, key: string, sort: string) {
		const params = it[key] as string[];
		// (Only what belongs to data has a `this`: the data.)
		const self = it.getter || it.method ? ["this"] : [];
		return this.with([...self, ...this.made(params, key)], () => {
			const told = `(${params.join()})`;
			const does =
				it.do === undefined
					? `return ${this.of(it, "give")};`
					: this.in("do", () => this.steps(it.do));
			if (it.getter || it.method)
				return `${it.getter ? "" : sort}${told} {${does}}`;
			if (sort === "*") return `(function*${told} {${does}})`;
			return `(${sort}${told} => {${does}})`;
		});
	}

	/** One after the other. What is made in them is known in all of them, for functions may speak of what comes later. */
	steps(
		list: readonly Step[],
		names: Iterable<string> = [],
		after?: { step: number; text: string },
	): string {
		return this.with(names, () => {
			const here = this.scopes.at(-1)!;
			for (const it of list) {
				if (typeof it !== "object" || Array.isArray(it)) continue;
				const { let: lets, def, async, gen, class: kind } = it as Told;
				for (const name of [def, async, gen, kind]) if (name) here.add(name);
				for (const text of Object.keys(lets ?? {}))
					for (const name of bindsOf(text)) here.add(name);
			}
			return list
				.map((it, i) => this.in(i, () => this.step(it)))
				.map((text, i) => (after?.step === i ? `${text}\n${after.text}` : text))
				.filter(Boolean)
				.join("\n");
		});
	}
	block(it: Told, key = "do", names: Iterable<string> = []) {
		return `{${this.in(key, () => this.steps(it[key], names))}}`;
	}
	/** Sets what a key says to its value: `"x"`, or `"x +"` for what is added. */
	sets(it: Told, of = "") {
		return this.in("set", () =>
			Object.entries(it.set as { [key: string]: Value }).map(([key, item]) =>
				this.in(key, () => {
					const [, target = key, sign = ""] =
						/^([^]*) (\*\*|<<|>>>?|\?\?|\|\||&&|[-+*/%|&^])$/.exec(key) ?? [];
					const whole = of
						? `${of}${target.startsWith("[") ? "" : "."}${target}`
						: target;
					this.formula(
						of ? `Object${target.startsWith("[") ? "" : "."}${target}` : target,
					);
					const text = `${whole} ${sign}= ${this.value(item)}`;
					return `${/^[{]/.test(text) ? `(${text})` : /^[[(]/.test(text) ? `;${text}` : text};`;
				}),
			),
		).join("\n");
	}
	step(it: Step): string {
		if (typeof it === "string") return `${it};`;
		if (Array.isArray(it)) return `${this.call(it)};`;
		const all = it as Told;
		const has = (key: string) => Object.hasOwn(all, key);
		if (has("note")) return "";
		if (has("let"))
			return this.in("let", () =>
				Object.entries(all.let as { [key: string]: Value })
					.map(([key, item]) => {
						this.read(key, madeIn);
						return `let ${key} = ${this.in(key, () => this.value(item))};`;
					})
					.join("\n"),
			);
		if (has("set"))
			return this.sets(all, has("of") ? `(${this.of(all, "of")})` : "");
		for (const [key, sort] of [
			["def", "function"],
			["async", "async function"],
			["gen", "function*"],
		] as const)
			if (has(key))
				return `${sort} ${all[key]}(${all.takes.join()}) ${this.block(all, "do", this.made(all.takes, "takes"))}`;
		if (has("give")) return `return ${this.of(all, "give")};`;
		if (has("if"))
			return `if (${this.when(all, "if")}) ${this.block(all)}${all.else ? ` else ${this.block(all, "else")}` : ""}`;
		if (has("for") || has("for await")) return this.each(all);
		if (has("loop")) return this.loop(all);
		if (has("while"))
			return `while (${this.when(all, "while")}) ${this.block(all)}`;
		if (has("again"))
			return `do ${this.block(all)} while (${this.when(all, "again")});`;
		if (has("choose")) return this.choose(all);
		if (has("try")) return this.attempt(all);
		if (has("fail")) return `throw ${this.of(all, "fail")};`;
		if (has("run")) return `${this.of(all, "run")};`;
		if (has("class")) return this.class(all);
		if (has("label")) return `${all.label}: ${this.oneOf(all)}`;
		if (has("break")) return `break ${all.break};`;
		if (has("continue")) return `continue ${all.continue};`;
		return this.block(all);
	}
	/** The loop that has the label: a block of its own would not be one to go on with. */
	oneOf(it: Told) {
		const does = (it.do as Step[]).flatMap((step, i) =>
			typeof step === "object" && "note" in step ? [] : [i],
		);
		return does.length === 1
			? this.in("do", () => this.in(does[0]!, () => this.step(it.do[does[0]!])))
			: this.block(it);
	}
	each(it: Told) {
		const waits = Object.hasOwn(it, "for await");
		const key = waits ? "for await" : "for";
		const made = this.in(key, () => this.read(it[key], madeIn));
		const name = it[key] as string;
		const kind = ["of", "in"].find((word) => Object.hasOwn(it, word));
		if (kind)
			return `for ${waits ? "await " : ""}(let ${name} ${kind} ${this.of(it, kind)}) ${this.block(it, "do", made)}`;
		const from = this.of(it, "from");
		const end = Object.hasOwn(it, "below") ? "below" : "to";
		return `for (let ${name} = ${from}; ${name} ${end === "below" ? "<" : "<="} ${this.with(made, () => this.of(it, end))}; ${name}++) ${this.block(it, "do", made)}`;
	}
	loop(it: Told) {
		const made = it.loop
			? this.in("loop", () => this.read(it.loop, headOf))
			: [];
		return this.with(made, () => {
			for (const key of ["while", "then"])
				if (it[key]) this.in(key, () => this.formula(it[key]));
			return `for (${it.loop}; ${it.while}; ${it.then}) ${this.block(it)}`;
		});
	}
	choose(it: Told) {
		const cases = this.in("cases", () =>
			(it.cases as Told[]).map((one, i) =>
				this.in(
					i,
					() =>
						`${Object.hasOwn(one, "is") ? `case ${this.of(one, "is")}` : "default"}: ${this.block(one)}`,
				),
			),
		);
		return `switch (${this.when(it, "choose")}) {${cases.join("\n")}}`;
	}
	attempt(it: Told) {
		const name = it.catch as string | undefined;
		const caught =
			name === undefined
				? ""
				: ` catch${name ? ` (${name})` : ""} ${this.block({ do: [], ...it }, "do", name ? this.in("catch", () => this.read(name, madeIn)) : [])}`;
		return `try ${this.block(it, "try")}${caught}${it.finally ? ` finally ${this.block(it, "finally")}` : ""}`;
	}
	class(it: Told) {
		const members = this.with(["this", ...(it.of ? ["super"] : [])], () =>
			this.in("members", () =>
				(it.members as Told[]).map((one, i) =>
					this.in(i, () => {
						if (one.field)
							return `${one.static ? "static " : ""}${one.field} = ${this.of(one, "is")};`;
						const kind = ["method", "get", "sets"].find((key) => one[key]);
						const head =
							kind === undefined
								? "constructor"
								: `${{ method: "", get: "get ", sets: "set " }[kind]}${one[kind]}`;
						const kept = ((one.keeps ?? []) as string[])
							.map((name) => `this.${name} = ${name};`)
							.join("");
						const takes = this.made(one.takes, "takes");
						// (There is no `this` before what the class is made of has been called.)
						const from = it.of
							? (one.do as Step[]).findIndex(
									(step) => Array.isArray(step) && step[0] === "super",
								)
							: -1;
						if (kept && it.of && from < 0)
							this.fault('keeps の前に ["super", …] を呼んでください');
						const body = this.in("do", () =>
							this.steps(one.do, takes, { step: from, text: kept }),
						);
						return `${head}(${one.takes.join()}) {${from < 0 ? kept : ""}${body}}`;
					}),
				),
			),
		);
		if (it.of) this.in("of", () => this.formula(it.of));
		return `class ${it.class}${it.of ? ` extends ${it.of}` : ""} {${members.join("\n")}}`;
	}
}

const said = /^(?:(\*|[\w$]+) as )?([\w$]+)$/;
/** The program of a part. `needs` are named as in the part. */
export function moduleOf(part: Part): string {
	const it = new Writer();
	const top = it.scopes[0]!;
	const lines: string[] = [];
	it.in("needs", () => {
		for (const [from, names] of Object.entries(part.needs ?? {}))
			it.in(from, () => {
				const whole = names.filter((name) => name.startsWith("* as "));
				const some = names.filter((name) => !name.startsWith("* as "));
				for (const name of names) {
					const [, , own] = said.exec(name) ?? [];
					if (own) top.add(own);
					else it.fault(`「${name}」は、読む名前の書き方ではありません`);
				}
				const place = JSON.stringify(from);
				for (const name of whole) lines.push(`import ${name} from ${place};`);
				if (some.length)
					lines.push(`import { ${some.join(", ")} } from ${place};`);
				if (!names.length) lines.push(`import ${place};`);
			});
	});
	for (const [from, names] of Object.entries(part.passes ?? {}))
		lines.push(
			`export ${names[0] === "*" ? "*" : `{ ${names.join(", ")} }`} from ${JSON.stringify(from)};`,
		);
	// (What the whole part makes stands beside what it reads: the film and the names it gives are told of both.)
	const all = part.do ?? [];
	lines.push(it.in("do", () => it.steps(all)));
	const own = new Set(all.flatMap((step) => madeBy(step)));
	it.with(own, () => {
		if (part.film !== undefined)
			lines.push(
				`export default ${it.in("film", () => it.value(part.film as Value))};`,
			);
		it.in("gives", () => {
			for (const name of part.gives ?? [])
				if (!it.scopes.some((scope) => scope.has(name.split(" as ")[0]!)))
					it.fault(`「${name}」は、この部品にありません`);
		});
	});
	if (part.gives?.length) lines.push(`export { ${part.gives.join(", ")} };`);
	if (it.faults.length) throw new Error(it.faults.slice(0, 20).join("\n"));
	return lines.join("\n");
}
function madeBy(step: Step): string[] {
	if (typeof step !== "object" || Array.isArray(step)) return [];
	const { let: lets, def, async, gen, class: kind } = step as Told;
	return [
		...[def, async, gen, kind].filter((name) => name !== undefined),
		...Object.keys(lets ?? {}).flatMap(bindsOf),
	];
}
