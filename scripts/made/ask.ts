/** What is asked of an AI for a model: to say what is wanted, to write it, to mend it, and to draw it better. */
import { z } from "zod";
import { namedCostumes } from "../write/catalog";
import type { Prompt } from "../write/round";
import { type Described, type Plan, planForm, type Values } from "./forms";

const schemaOf = (form: z.ZodType) =>
	z.toJSONSchema(form, { target: "draft-7", io: "input" });

/** The model that is before somebody who asks on. */
export type Before = {
	code: string;
	plan: Plan;
	values: Values;
	/** What stands beside it, if two are seen. */
	against?: Values | undefined;
} & Pick<Described, "params" | "quantities" | "assumes">;
export type Said = { request: string; says: string };

const reception = `あなたは、3Dで説明や場面を見せるchatの受付です。頼みを読み、まず言葉で答え、何を作るかを決めます。
kind：
model＝仕組み・理由・関係・大きさを、値を変えながら見る模型を新しく作る。
scene＝人や動物や物が出て何かをする、物語や様子や風景。今見えている場面を直す頼みも。
both＝場面の中の仕組みも聞かれている。
words＝絵にする必要が無い、絵にすべきでない、または条件を聞き返さないと決まらない。
今見えているのが模型のときだけ、次の2つも選べる：
values＝今の模型の値を動かせば、その絵が答えになる。setに動かす値だけを、againstに比べる相手の値だけを書く。比べる相手が今の値ならagainstは空。もう聞かれた条件になっているなら、setはその値のまま、againstに比べる相手を書く。
rewrite＝今の模型に足すか直すかしないと、聞かれた事が絵に出ない。このときexpectsの最初は、今聞かれた変化そのものにする。
title：何の話かが分かる短い題。
says：頼んだ人への答え。日本語2〜4文。模型の数はまだ無いので、確かな事だけを書き、計算していない数は書かない。諸説ある事と条件による事は、言い切らない。
模型を作るとき（model、both、rewrite）だけ、下も書く。ほかのときは空にする。
core：絵の中に形・動き・色・矢印で見えなければ、答えにならない事。原因そのものを1〜2個。言葉で済む事は入れない。
shows：ほかに見えるとよい事。0〜3個。
values：見る人が変えられる値1〜4個。
beside：2つの場合の違いや、一方だけがそうなる理由を聞かれていればtrue。2つが初めから左右に並ぶ。このときexpectsの最初は、その2つの違いにする。1つの物の仕組みならfalse。
expects：値を変えたときに、どの量がどちらへ動くはずか、変わらないはずか。sureは textbook（教科書どおり）、depends（条件による）、disputed（諸説ある）のどれか。`;

export const planPrompt = (
	request: string,
	{
		said = [],
		scene,
		model,
	}: { said?: Said[]; scene?: boolean; model?: Before | undefined } = {},
): Prompt => ({
	system: reception,
	user: [
		...(said.length
			? [
					`これまでの話：\n${said.map((it) => `頼み：${it.request}\n答え：${it.says}`).join("\n")}`,
				]
			: []),
		model
			? `今見えている物：模型「${model.plan.title}」\nparams：${JSON.stringify(model.params)}\n今の値：${JSON.stringify(model.values)}${model.against ? `（左に並んで見えている比べる相手：${JSON.stringify(model.against)}）` : ""}\n出している量：${JSON.stringify(Object.values(model.quantities).map(({ label, unit }) => `${label}（${unit}）`))}\n見せている事：${[...model.plan.core, ...model.plan.shows].join("／")}\n置いた仮定：${model.assumes.join("／")}`
			: scene
				? "今見えている物：場面（台本で動く劇）"
				: "今見えている物：無し",
		...(!model &&
		!scene &&
		!said.length &&
		namedCostumes(request).some(({ label }) => label === request.trim())
			? [
					"登録された役名だけの頼みです。その役の演者を見せる scene を選びます。",
				]
			: []),
		`頼み：${request}`,
	].join("\n\n"),
	schema: schemaOf(planForm),
});

const drawing = `export const scales = { name: { unit: "cm", reach: 1.0, most: 2.5 } };  // reach: how long in the scene the largest at the first values is to be, large enough to be seen at a glance; most: the longest there is room for at any values. The player finds the factor, one for all values, and tells it
export const camera = { eye: [x,y,z], to: [x,y,z], fov: 35 };  // 16:9, all in it; the scene is about 10 across
export const looks = [t1, t2, t3, t4];  // the four moments at which the cause is seen best and which differ most: both ends of a swing, each stroke of an engine
export function things({ q, s }, t, scaled) { return { caption, things: [ … ] }; }  // all that is there now, anew each time. scaled("name", x) → x of that unit as a length in the scene: every way or size that stands for a quantity goes through it`;
const system = `You make small interactive 3D explanations. Somebody asks how or why something works; you write a model that they can watch, turn and change. You write sums and a list of what is there; a player draws it.
Write one ES module in plain JavaScript. Import nothing; no DOM, network, clock or Math.random; helpers and constants of your own are fine. Nothing is kept from one call to the next: solve and things give the same for the same values and t, in whatever order they are called.
export const params = { name: { label: "日本語", unit: "", min, max, step, initial } or { label, of: [{ value: "a", label: "日本語" }, …], initial } };  // 1 to 4. Begin with ordinary values, never at an end, so that both ways can be tried
export const quantities = { key: { label: "日本語", unit: "", digits: 1, scale: "name" } };  // 3 to 6: the numbers shown. scale only for those drawn as a length, a way or an arrow
export const assumes = ["…"];  // 1 to 4 short Japanese sentences: what is left out, slowed or disputed
export const long = 12;  // seconds of the picture in which all is seen once; then it goes on or begins again
export const claims = [{ of: 0, set: { name: value }, against: { name: value }, quantity: "key", way: "up", at: t }];  // of what is to come of it, by its number, all that your params and quantities can tell: from against to set the quantity goes "up", "down" or stays the "same" (at: at which t, if that matters), at most 8. They are tried with your sums
export function solve(v, t) { return { q: { key: number }, s: { … } }; }  // by real laws in real units; q has all quantities, s positions and states. If t is turned into a phase, do it so that the picture is right at any t
${drawing}
A thing is data, with an id of its own that stays the same from moment to moment. All have at: [x,y,z], turn: [x,y,z] in degrees or dir: [x,y,z] (the direction of its own y axis, never a place: [0,1,0] is up, wherever the thing is), color, opacity, glow: true:
{ is: "box", size: [w,h,d] } { is: "ball", r } { is: "cylinder", r, top, h, open } { is: "cone", r, h } { is: "ring", r, thick } (thick: 0.05) — the middle is at \`at\`
{ is: "tube", points, r, closed }  { is: "turned", profile: [[radius, y], …], sweep: 180 } round the y axis, half of it with sweep 180 to look inside  { is: "plate", outline: [[x,y], …], holes, depth } cut from a board, in x and y, thick along +z  { is: "sheet", rows: [[[x,y,z], …], …] } a surface through a grid of points
{ is: "balls", points: [[x,y,z], …], r: number or one each, color: one or one each } up to 600, for all that flows and whatever there are many of: no more than 300 things in all  { is: "line", points, color, thick } thick: its radius in the scene, 0.02 to 0.08
{ is: "arrow", at, dir, of: "key", value, color, thick } from \`at\` on in the direction dir, as long as the value says (thick: 0.05 to 0.15)
{ is: "graph", at, size: [w,h], x: [from,to], y: [from,to], lines: [{ color, points: [[x,y], …] }], dots: [{ color, at: [x,y] }] }
{ is: "label", at, text } at most 8, short Japanese names; the player keeps them apart
caption: one short Japanese sentence on what is to be seen now. A number in it only as {key}: the player puts number and unit there, so write no unit after it.
Show the cause itself, not a sign of it: cut things open where the inside matters, flows as balls, forces as arrows, heat as colour. Everything that must be seen is given to you: each has to be there as shape, movement, colour or arrow, large, in front, and never only as words. What moves has to move far, a tenth of the picture or more. What comes of another value has to be told from before at a glance with nothing read: another size, way, number of balls, speed or colour, and not a number alone. Do not set another case beside it: the player shows before and after side by side when a value is changed. Look: clear flat colours, light grey room.
Before you answer, go through it: every variable defined, every index in range, parts attached to one another, nothing through anything else, and the quantities what a textbook would say. Write no more code than it needs.`;

const listed = (all: readonly string[]) =>
	all.map((it) => `- ${it}`).join("\n");
const wanted = (request: string, plan: Plan) =>
	[
		`They ask: ${request}`,
		`The answer they have been given in words: ${plan.says}`,
		`What must be seen, or it is no answer:\n${listed(plan.core)}`,
		plan.shows.length > 0 &&
			`What is to be seen besides:\n${listed(plan.shows)}`,
		`What they may change: ${plan.values.join("、")}`,
		plan.expects.length > 0 &&
			`What is to come of it:\n${plan.expects.map(({ change, effect, sure }, i) => `${i}. ${change} → ${effect} (${sure})`).join("\n")}`,
		plan.beside &&
			"They ask how two cases differ. The player shows both beside each other from the beginning, and claims[0] says which: against is the one on the left, set the other on the right. Draw one case only, whichever the values say, and have the two look as different as they are.",
	]
		.filter(Boolean)
		.join("\n");

const codeForm = z.object({
	code: z.string().min(1).max(200_000).describe("The whole module"),
});
const drawingForm = z.object({
	drawing: z
		.string()
		.max(100_000)
		.describe("scales, camera, looks and things, and helpers for them"),
});

export const writePrompt = (
	request: string,
	plan: Plan,
	before?: Pick<Before, "code" | "values">,
): Prompt => ({
	system,
	user: before
		? `${wanted(request, plan)}\n\nThey have this model of yours before them, at the values ${JSON.stringify(before.values)}:\n${before.code}\n\nGive the whole module anew: the same view, colours, names and labels of params, quantities and scales, and the same conditions and laws, with what is asked for now added so that it cannot be missed. claims[0] is what they ask for now: the player begins with it, before and after beside each other, and moves the values from the one to the other.`
		: wanted(request, plan),
	schema: schemaOf(codeForm),
});

/** To mend what a machine has found: once. */
export const mendPrompt = (
	request: string,
	plan: Plan,
	code: string,
	faults: readonly string[],
): Prompt => ({
	system,
	user: `${wanted(request, plan)}\n\nYou wrote:\n${code}\n\nIt fails:\n${listed(faults)}\nGive the whole module, mended.`,
	schema: schemaOf(codeForm),
});

const lookForm = z.object({
	weak: z.array(z.string().max(400)).max(8),
	doubts: z.array(z.string().max(300)).max(4),
});
export type Look = z.infer<typeof lookForm>;
/** Has somebody who did not write it look at the picture and the numbers. */
export const lookPrompt = (
	request: string,
	plan: Plan,
	numbers: string,
	picture: Prompt["picture"],
	/** What the lower rows of the picture are to show. */
	changes: readonly string[] = [],
): Prompt => ({
	system: `3Dの説明の絵と数を調べる人です。上の2段は、同じ模型の4つの時刻です。その下に段があれば、値を変えた結果で、左が変える前、右が変えた後の、同じ時刻どうしです。
weak：見えるべき事が、文字ではなく形・動き・色・矢印の大きさとして一目で見えるかを調べ、見えない物だけを、なぜ見えないか（小さい、隠れている、動きが小さい、無い）と一緒に挙げます。全部見えれば空にします。
doubts：計算された数を見て（→は時刻が進むにつれて変わる事）、教科書に照らして向きが逆か、桁が大きく違う物だけを、見る人への短い日本語で挙げます。確かでなければ挙げません。無ければ空にします。`,
	user: `頼み：「${request}」\n見えるべき事：\n${[...plan.core, ...plan.shows, ...changes.map((it) => `左右の違いとして：${it}`)].map((it, i) => `${i + 1}. ${it}`).join("\n")}\n\n計算された数：\n${numbers}`,
	schema: schemaOf(lookForm),
	picture,
});

/** Has it drawn better by whoever wrote it. The sums are not given back: they stay as they are. */
export const redrawPrompt = (
	request: string,
	plan: Plan,
	code: string,
	weak: readonly string[],
	picture: Prompt["picture"],
): Prompt => ({
	system,
	user: `${wanted(request, plan)}\n\nYou wrote:\n${code}\n\nThe picture shows it as drawn: above, four moments; below, before on the left and after on the right, what comes of other values. Somebody who looked at it does not see:\n${listed(weak)}\nMend these so that they are seen at a glance: larger, in front, moving farther, with a stronger reach, nothing else in the way; take away what does not matter. The sums are right and stay as they are: params, quantities, solve and every helper that they use are kept. Give only these four anew, and what helpers they need besides:\n${drawing}`,
	schema: schemaOf(drawingForm),
	picture,
});

const read =
	<T>(form: z.ZodType<T>) =>
	(text: string): T =>
		form.parse(JSON.parse(text));
export const planOf = read(planForm);
export const codeOf = (text: string) => read(codeForm)(text).code;
export const lookOf = read(lookForm);
export const drawingOf = (text: string) => read(drawingForm)(text).drawing;
