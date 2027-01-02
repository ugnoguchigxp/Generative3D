/** The ways to change its example that a note tells under it: each made of the example as it is told, to be tried and drawn. */
import { check } from "../../src/play";
import { registered } from "../play/registered";
import { block, keep, takenTo } from "./example";
import { known, planOf } from "./known";

type Values = Record<string, unknown>;
type Script = { props?: { id: string; prop: string; values?: Values }[] };
type Way = { told: string; script?: Script };

const nameOf = (told: string) => told.split(/[:：]/)[0]!;
const objectIn = (code: string): Values | undefined => {
	try {
		return JSON.parse(code.startsWith("{") ? code : `{${code}}`) as Values;
	} catch {
		return undefined;
	}
};
/** What the values become if one does as this line says; nothing if it asks for more than other values. */
function changed(told: string, values: Values, names: readonly string[]) {
	const line = told.slice(nameOf(told).length);
	const codes = [...line.matchAll(/`([^`]+)`/g)].map((it) => it[1]!.trim());
	if (/`values` を消す/.test(line)) return {};
	const gone = /`values` から `([\w-]+)` を消す/.exec(line)?.[1];
	if (gone) return { ...values, [gone]: undefined };
	if (/消す|消し|外す|外し|`(?:begins|props|cast|use|how|b\d+)`/.test(line))
		return;
	const isOwn = (it: Values) =>
		Object.keys(it).length > 0 &&
		Object.keys(it).every((key) => names.includes(key));
	for (const code of codes) {
		const it = objectIn(code);
		if (!it) continue;
		if ("values" in it && Object.keys(it).length === 1)
			return { ...values, ...(it.values as Values) };
		if (isOwn(it)) return code.startsWith("{") ? it : { ...values, ...it };
		return;
	}
	const [, key, to] =
		[...line.matchAll(/`([\w-]+)` を `"?([^`"]+)"?`/g)].find((it) =>
			names.includes(it[1]!),
		) ?? [];
	return key && to
		? { ...values, [key]: Number.isNaN(Number(to)) ? to : Number(to) }
		: undefined;
}
/** Each with its script, if a machine can tell from the line what to change. */
export function waysOf(name: string, text: string): Way[] {
	const plan = planOf(name);
	const json = block(text, "json");
	if (!json || plan?.kind !== "props") return [];
	const names = Object.keys(known.props[plan.own]!.values ?? {});
	const below = text.slice(text.indexOf(json) + json.length);
	return [...below.matchAll(/^- (.+)/gm)].map((it) => {
		const told = it[1]!;
		const script = JSON.parse(json) as Script;
		const all = script.props?.filter((one) => one.prop === plan.own) ?? [];
		const one = all.find(({ id }) => told.includes(`\`${id}\``)) ?? all[0];
		const values = one && changed(told, one.values ?? {}, names);
		if (!values) return { told };
		one.values = values;
		return { told, script };
	});
}
/** What is wrong with a script; a creature says so of its values by an error. */
function wrongWith(script: Script) {
	try {
		return check(JSON.parse(JSON.stringify(script)), registered).faults.map(
			(it) => `${it.of} ${it.why}`,
		);
	} catch (error) {
		return [String(error)];
	}
}
export const wayFaults = (name: string, text: string) =>
	waysOf(name, text).flatMap(({ told, script }) =>
		(script ? wrongWith(script) : []).map(
			(it) => `変え方「${nameOf(told)}」を例に当てると、検査で落ちます: ${it}`,
		),
	);
/** Writes them beside the example: which are to be drawn, and which somebody has to make by hand. */
export async function waysTaken(name: string, text: string) {
	const files: string[] = [];
	const left: string[] = [];
	for (const [i, { told, script }] of waysOf(name, text).entries()) {
		const file = `${takenTo(name)}-way${i + 1}.json`;
		if (!script) left.push(nameOf(told));
		else {
			await keep(file, JSON.stringify(script, null, "\t"));
			files.push(file);
		}
	}
	return { files, left };
}
