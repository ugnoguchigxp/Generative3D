import { spec, stamp, type Key } from "../../src/explain/core/catalog";
import { check } from "../../src/explain/core/protocol";
import {
	type DocumentState,
	type Scene,
	validateScene,
	visible,
} from "../../src/explain/core/scenario";
import {
	expand,
	templates,
	type Template,
} from "../../src/explain/core/templates";
import {
	courtVersion,
	fixedVisitors,
	visitorCount,
} from "../../src/explain/core/templates/court";
import { courtOptions } from "../../src/explain/core/templates/court-options";
import type { Inquiry, Packet } from "./discovery";

export const searchHelp =
	'新規場面はscope:templateで場面名をfind。scene:{range:[原文開始,終了]}必須。intent.nodesは明示の必須部品のみ、初期値はintent.args。法廷の芝居・証拠提示はpresentでなく、args,refs,nodesなしでintent:{mode:"change",effects:[{op:"perform",parts:["events","shots"]}]}。全員の反応は同じeffectにreact:"all"必須。西部劇はpartsに"stage"追加。単品・追加はscope:partで不足分をfind。実験・計算・図表はscope省略。';
const directionHelp = `法廷の芝居・撮影・配役・舞台変更はperform。現在の編集はintent:{mode:"change",effects:[{op:"perform",parts:[変更キーのみ]}]}。proposal:{kind:"perform",version:1,base:新規0または現在版,変更キー:値}。partsはevents,shots,cast,stageのうち変更するキー。初演はeventsとshots両方、撮影だけはshotsだけ。指示から動作とカットを演出し、指定外のキーを出さない。
eventsは最大12行[役,動作,基準番号,遅れコマ]、24fps。0は場面冒頭、1から前の動作の行番号。その開始からの遅れを整数で。showのみ基準は提示完了（冒頭基準で27コマ以降）。役はcounsel弁護士,witness証人,prosecutor検察官,judge裁判長,defendant被告人。動作はshow(弁護士の書類提示・両手108コマ),back(のけぞる36),flinch(びくり27),shake(首振り44),cover(顔を覆う43)。同じ役の身体動作を重ねない。表情grave,surprised,troubledと視線look(5列目に相手の役かpaper)は身体と重ねられる。群衆はextrasのflinchを1回。全員反応の依頼ではeffectにreact:"all"を指定し、主要5役全員(弁護士・被告人も)とextrasに各1件以上surprised/back/flinchを含める。例[["counsel","show",0,27],["witness","look",1,0,"paper"],["witness","back",1,24]]。反応の間は指定優先。
shotsは1〜4行[役,サイズ,基準番号,ずれコマ]。初回は必ず0,0。次は前カットから29コマ以上。サイズmedium(上半身と手),close(顔),push(寄る)。全景は["room","wide",0,0]。尺は最低168コマ、最終動作終了+16まで。stageはcourtまたはfrontier(西部劇)。castは役同士の配役交換のみ(例{counsel:"defendant",defendant:"counsel"})。未登録の人物名指定はunsupported。\n`;
const templateHelp =
	"一致する場合は{bindings,roles,proposal:{kind:compose,version:1,template:候補のchoice,args:plan.intent.argsと同じか空}}。nodes指定時だけroles:{要求ID:役ID}、keyのrefは各役のkeyへ。effectsがあればcomposeはsetupへ。presentならproposal:{kind:edit,version:1,base:0,changes:[{target:paper,invoke:{op:present}}]}。合う場面がなく部品が明記済みなら{scope:part,find:[部品名],reason:incompatible}で切替。部品が未指定なら{kind:suggest,version:1,parts:[具体名2〜4件]}で組み合わせを確認。";
function operations(s: Scene) {
	if (s.template === courtVersion) {
		return {
			...courtOptions(s),
			direction: directionHelp,
			staging: s.staging,
			gallery: { fixed: fixedVisitors, total: visitorCount(s) },
			guide:
				"paperのpresentは弁護人の証拠提示、1秒後の証人の動揺、検察官と裁判長の驚きを自動カメラfollowで連続再生。単独で使う。roomのviewはwide全景/above俯瞰/gallery傍聴席全体/to-ID寄る/from-ID本人の目線。人は姿勢を追い、席は固定。席そのものは末尾Seatまたは座席記号。配置説明はproposal:{kind:explain,target:人や物のID、席はroom.席ID、傍聴席全体はroom.gallery}。傍聴人は固定の人数と席替えできるguestsの合計。警備員は別。証言・人物の強調はいずれもroomのspeakerを対象IDにset。追加は空席にfill、席替えは本人のseatだけをset。invokeは効果にもop,targetと全引数を置く。",
		};
	}
	const shown = visible(s);
	return s.nodes
		.filter((n) => shown.includes(n) || shown.some((v) => v.from === n.id))
		.map((n) => {
			const { title, fields, views, parts, action, condition } = spec(n.key);
			return { id: n.id, title, fields, views, parts, action, condition };
		});
}
export function cards(entries: Map<Template, string>, prefix: string) {
	return JSON.stringify({
		candidates: [...entries].map(([key, note], i) => {
			const s = expand(key);
			return {
				choice: prefix + "c" + (i + 1),
				key,
				...templates[key],
				note,
				keys: Object.fromEntries(s.nodes.map((n) => [n.id, n.key])),
				operations: operations(s),
			};
		}),
		guide: templateHelp,
	});
}
function editForms(s: Scene) {
	const lead = visible(s).find((n) => spec(n.key).views);
	if (!lead) return;
	const forms: object[] = [];
	const target = { via: "id", id: lead.id };
	const view = spec(lead.key).views!.find((v) => v !== lead.view);
	if (view)
		forms.push({
			effect: { op: "view", target, value: view },
			change: { target: lead.id, view },
		});
	for (const n of visible(s)) {
		const opening = spec(n.key).opening;
		if (!opening) continue;
		const op = n.values.open === "yes" ? "close" : "open";
		forms.push({
			effect: { op, target: { via: "id", id: n.id }, part: opening.part },
			change: {
				target: opening.viaPart ? n.id + "." + opening.part : n.id,
				invoke: { op },
			},
		});
	}
	if (s.template === courtVersion) {
		const { invoke } = courtOptions(s);
		for (const [id, instruction] of [
			["room", invoke.room?.[0]],
			...invoke.paper.map((instruction) => ["paper", instruction] as const),
		] as const) {
			if (instruction)
				forms.push({
					effect: { ...instruction, target: { via: "id", id } },
					change: { target: id, invoke: instruction },
				});
		}
	}
	return forms;
}
export function currentInfo(s: Scene) {
	return JSON.stringify({
		candidates: [],
		operations: operations(s),
		template: s.template,
		examples: editForms(s),
		guide:
			"表示中の対象で完結すれば検索不要。{destination:{topic:free,start:current},intent,proposal}を直接返す。観察では他の対象を維持し、視点だけはmode:observe。examplesは書式見本。依頼内容に合わせて値とIDを入れ、effectをintent.effectsに、changeをproposal.changesに置く。effectsのtargetは必ずオブジェクト、changesのtargetだけ文字列。viewはsetの外。removeは明示的な撤去の依頼に限る。setのhigh/幾何寸法はm単位。addはintent.effectsのvalueに{id,key:{ref:1},place}、proposalのaddはkeyをchoiceに置換。新規か不足時だけfind。" +
			searchHelp,
	});
}

// IDs belong to a single round. Canonical cN never crosses a scoped AI boundary.
export function readChoices(packet: Packet, response: Record<string, unknown>) {
	const last = packet.searches?.at(-1);
	if (!last?.prefix) return;
	check(
		packet.plan &&
			JSON.stringify(packet.choices) === JSON.stringify(last.choices) &&
			JSON.stringify(last.versions) ===
				JSON.stringify(
					last.scope === "template"
						? last.templates
						: packet.choices.map(stamp),
				),
	);
	function visit(x: unknown) {
		if (!x || typeof x !== "object") return;
		for (const [k, v] of Object.entries(x)) {
			if (k === "choice" || k === "template") {
				check(
					(k === "template") === (last!.scope === "template") &&
						typeof v === "string" &&
						v.startsWith(last!.prefix!),
				);
				(x as Record<string, unknown>)[k] = v.slice(last!.prefix!.length);
			} else visit(v);
		}
	}
	visit(response);
}
export function lookupInfo(
	scope: "template" | "part",
	round: number,
	choices: Key[],
	names: Template[],
) {
	const versions = scope === "template" ? names : choices.map(stamp);
	return {
		scope,
		versions,
		templates: names,
		prefix: crypto.randomUUID().slice(0, 8) + "-" + round + scope[0] + "-",
	};
}

// Send the registered cast once by reference, preserving all editable state for each pane.
type Compact = {
	staging?: Scene["staging"];
	motion?: Scene["motion"];
	template: typeof courtVersion;
	count: number;
	values: Scene["nodes"][number]["values"][];
	view?: string;
	selected?: string;
	progress: number;
};
function pack(s: Scene): Scene | Compact {
	if (s.template !== courtVersion) return s;
	validateScene(s);
	return {
		motion: s.motion,
		staging: s.staging,
		template: courtVersion,
		count: s.nodes.filter((n) => n.key === "visitor").length,
		values: s.nodes.map((n) => n.values),
		view: s.nodes[0]!.view,
		selected: s.selected,
		progress: s.progress,
	};
}
function unpack(v: Scene | Compact): Scene {
	if ("nodes" in v) return v;
	check(v.template === courtVersion);
	const s = expand(v.template, { guests: v.count });
	check(v.values.length === s.nodes.length);
	s.nodes.forEach((n, i) => (n.values = v.values[i]!));
	s.nodes[0]!.view = v.view;
	s.selected = v.selected;
	s.motion = v.motion;
	if (v.staging !== undefined) s.staging = v.staging;
	s.progress = v.progress;
	validateScene(s);
	return s;
}
function panes<T>(doc: DocumentState, encode: (s: Scene) => T) {
	return {
		scene: encode(doc.scene),
		previous: doc.previous && encode(doc.previous),
		comparison: doc.comparison && encode(doc.comparison),
	};
}
export function encodeInquiry(q: Inquiry) {
	return JSON.stringify({ ...q, current: q.current && panes(q.current, pack) });
}
export function decodeInquiry(raw: string) {
	const q = JSON.parse(raw) as Inquiry;
	if (q.current) q.current = panes(q.current, unpack);
	return q;
}
