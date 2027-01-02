/**
 * The program of the theater: one script with what every work is played with, and scripts that are loaded for a work
 * that names what is in them (./parts.ts). They say themselves to `window.theaterCode`, in any order; what one of them
 * has runs when it is first needed. So they are classic scripts, which a page can load without a server.
 */
import { dirname, join, relative, resolve } from "node:path";
import { wears, worlds } from "../../src/people/costumes";
import type { World } from "../../src/people/worlds/world";
import { type Part, type PartName, hubs, parts } from "./parts";

/** What the screen and the page of a work begin with. */
const SCREEN = "scripts/play/screen.ts";
const PAGE = "scripts/play/page.ts";

export type Program = {
	/** By their names, which change with what is in them. */
	scripts: ReadonlyMap<string, string>;
	/** The names of the scripts that the screen has with it. */
	screen: readonly string[];
	/** The same of a page that plays a work with these parts. */
	page(of: readonly PartName[]): string[];
	/** What a page needs for each part besides, and for any work, as the screen has to know it. */
	listed: Listed;
	/** The files that all of it was made of. */
	sources: ReadonlySet<string>;
};
/** The scripts that a page is played with, by the parts of its work. */
export type Listed = {
	page: readonly string[];
	parts: Readonly<Record<string, readonly string[]>>;
};
/**
 * Keeps what the scripts say, and runs each once, when somebody first needs it. `nothing` is in place of what was not
 * loaded: lists and tables come out empty of it, as the program begins, and a name that is in none of them no work has.
 */
export const keeper = `window.theaterCode=(()=>{
	const told=new Map(),made=new Map();
	const need=(name)=>{
		let it=made.get(name);
		if(!it){
			const own=told.get(name);
			if(!own)throw new Error("読み込んでいない部品です。"+name);
			made.set(name,it={exports:{}});
			own(it,it.exports,(other)=>need(other.replace("./","")));
		}
		return it.exports;
	};
	const nothing=new Proxy(()=>{},{
		get:(_,name)=>name===Symbol.toPrimitive?()=>"":name==="done"||nothing,
		apply:()=>nothing,
		ownKeys:()=>[],
		getOwnPropertyDescriptor:()=>undefined,
	});
	return {
		tell(name,own,file){
			if(!told.has(name))told.set(name,own);
			if(file)told.set(file,(it)=>{it.exports=need(name)});
		},
		need,
		has:(name)=>told.has(name),
		later:async(name)=>need(name),
		part:(file)=>told.has(file)?need(file):undefined,
		nothing,
		fails:(file)=>{
			const fail=()=>{throw new Error("この作品に付いていない部品です。"+file)};
			return new Proxy(fail,{get:fail});
		},
	};
})();`;
/** What runs the scripts that were loaded: the screen, or the page of a work. */
export const begins = { screen: begin(SCREEN), page: begin(PAGE) };
function begin(file: string) {
	return `window.theaterCode.need(${JSON.stringify(file)});`;
}

/** What stands for a file of a part where a hub asks for it: what was loaded of it, or else what there is without it. */
async function looksFor(root: string, file: string, { away }: Part) {
	const text = await Bun.file(join(root, file)).text();
	const names = new Bun.Transpiler({ loader: "ts" }).scan(text).exports;
	const at = JSON.stringify(file);
	const without =
		away === "world"
			? await unworn(join(root, file))
			: `window.theaterCode.${away === "fails" ? `fails(${at})` : "nothing"}`;
	return [
		`const $it=window.theaterCode.part(${at}),$none=$it?undefined:${without};`,
		...names.map((name) => `export const ${name}=$it?$it.${name}:$none;`),
	].join("\n");
}
/** Keep the names for validation, leaving the cuts, colours and roles in the optional script. */
async function unworn(path: string) {
	const all = Object.values((await import(path)) as Record<string, World>);
	const {
		name,
		label,
		roles,
		garments = {},
	} = all.find((it) => Array.isArray(it.roles))!;
	const named = ({ name, label }: { name: string; label: string }) => ({
		name,
		label,
	});
	// A garment may be borrowed by another world, e.g. a Roman mantle in a medieval tale.
	const borrowed = worlds
		.filter((world) => world.name !== name)
		.flatMap((world) => world.roles);
	const known = Object.fromEntries(
		Object.entries(garments).map(([slot, kinds]) => [
			slot,
			kinds.map((kind) =>
				borrowed.some((role) => wears(role, kind.name)) ? kind : named(kind),
			),
		]),
	);
	return `{...${JSON.stringify({ name, label, garments: known })},roles:${JSON.stringify(
		roles.map(named),
	)}.map((role)=>new Proxy(role,{get(own,name){
	if(name in own||typeof name==="symbol")return own[name];
	throw new Error(${JSON.stringify(`この作品に付いていない衣装です。${name}.`)}+own.name);
}}))}`;
}

/** Cuts the imports that the hubs make of these parts. */
export const apart = (
	root: string,
	names = Object.keys(parts) as readonly PartName[],
): Bun.BunPlugin => ({
	name: "apart",
	setup(build) {
		const files = new Map(
			names.flatMap((name) => {
				const part: Part = parts[name];
				return part.files.map((file) => [file, part] as const);
			}),
		);
		const cut = new Set(hubs);
		const name = (path: string) => relative(root, path);
		build.onResolve({ filter: /^\./ }, ({ path, importer }) => {
			if (!cut.has(name(importer))) return;
			const to = name(resolve(dirname(importer), path));
			const file = [`${to}.ts`, `${to}/index.ts`].find((it) => files.has(it));
			return file ? { path: file, namespace: "apart" } : undefined;
		});
		build.onLoad({ filter: /./, namespace: "apart" }, async ({ path }) => ({
			loader: "js",
			contents: await looksFor(root, path, files.get(path)!),
		}));
	},
});

/**
 * What only a module may say, as a classic script says it. What is imported later was loaded with the rest, and runs
 * when it is asked for; what Bun has load ahead of it there is nothing of.
 */
function classicOf(text: string) {
	const made = text
		.replaceAll("import.meta.url", "document.baseURI")
		.replace(
			/\([\w$.]+\("(\w+)"[^()]*\),import\("\.\/\1\.js"\)\)/g,
			'window.theaterCode.later("$1.js")',
		)
		.replace(
			/(?<![\w$.])import\("\.\/(\w+\.js)"\)/g,
			'window.theaterCode.later("$1")',
		);
	const [left] = /(?<![\w$.])import(?:\.meta|\()/.exec(made) ?? [];
	if (left) throw new Error(`a classic script cannot say ${left}`);
	return made;
}

const programs = new Map<string, Promise<Program>>();
/** It takes a second to make, and does for every work. */
export function programOf(root: string) {
	let program = programs.get(root);
	if (!program) {
		program = make(root);
		programs.set(root, program);
		// (What failed once may not fail again.)
		program.catch(() => programs.delete(root));
	}
	return program;
}

/** `also` names more files to begin with, for a test. */
export async function make(
	root: string,
	also: readonly string[] = [],
): Promise<Program & { from(files: readonly string[]): string[] }> {
	const first = [
		SCREEN,
		PAGE,
		...also,
		...Object.values<Part>(parts).flatMap(({ files }) => files),
	];
	const { outputs, metafile } = await Bun.build({
		entrypoints: first.map((file) => join(root, file)),
		root,
		target: "browser",
		minify: true,
		splitting: true,
		metafile: true,
		// (Or else they are told from wherever this runs: the studio has a folder of its own.)
		absPaths: ["metafile"],
		naming: { entry: "[hash].js", chunk: "[hash].js" },
		plugins: [apart(root)],
	});
	const nameOf = (path: string) => path.split("/").at(-1)!;
	const texts = new Map(
		await Promise.all(
			outputs.map(
				async (it) => [nameOf(it.path), classicOf(await it.text())] as const,
			),
		),
	);
	/** Of each script: the file that it begins with, if it is one of `first`, and the scripts that it needs. */
	const about = new Map(
		Object.entries(metafile!.outputs).map(([path, it]) => [
			nameOf(path),
			{
				file: it.entryPoint && relative(root, it.entryPoint),
				needs: it.imports.map(({ path }) => nameOf(path)),
			},
		]),
	);
	const classic = await Bun.build({
		entrypoints: [...texts.keys()].map((name) => `/program/${name}`),
		files: Object.fromEntries(
			[...texts].map(([name, text]) => [`/program/${name}`, text]),
		),
		target: "browser",
		format: "cjs",
		minify: true,
		// (They are told of each other by name, and stay apart.)
		plugins: [
			{
				name: "others",
				setup(build) {
					build.onResolve({ filter: /^\.\// }, ({ path }) => ({
						path,
						external: true,
					}));
				},
			},
		],
		naming: "[name].js",
	});
	const scripts = new Map(
		await Promise.all(
			classic.outputs.map(async (it) => {
				const name = nameOf(it.path);
				const { file } = about.get(name)!;
				const own = JSON.stringify(name);
				return [
					name,
					`window.theaterCode.tell(${own},function(module,exports,require){"use strict";${await it.text()}\n}${file ? `,${JSON.stringify(file)}` : ""});`,
				] as const;
			}),
		),
	);
	const byFile = new Map(
		[...about].flatMap(([name, { file }]) => (file ? [[file, name]] : [])),
	);
	const from = (files: readonly string[]) => {
		const all = new Set<string>();
		const add = (name: string) => {
			if (all.has(name)) return;
			all.add(name);
			about.get(name)!.needs.forEach(add);
		};
		for (const file of files) add(byFile.get(file)!);
		return [...all];
	};
	const page = (names: readonly PartName[]) =>
		from([PAGE, ...names.flatMap((name) => (parts[name] as Part).files)]);
	const always = page([]);
	return {
		scripts,
		from,
		screen: from([SCREEN]),
		page,
		listed: {
			page: always,
			parts: Object.fromEntries(
				(Object.keys(parts) as PartName[]).map((name) => [
					name,
					page([name]).filter((it) => !always.includes(it)),
				]),
			),
		},
		sources: new Set(Object.keys(metafile!.inputs)),
	};
}
