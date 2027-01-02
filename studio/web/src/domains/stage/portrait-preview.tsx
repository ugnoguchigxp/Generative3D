import { RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Profile } from "@shared/schemas/profiles";
import {
	bodyDials,
	castOf,
	faceDials,
	hairDials,
	lookDials,
	moods,
	YOUNGEST,
} from "@shared/stage/portrait";
import {
	openPortrait,
	type PortraitOptions,
	type PortraitShape,
} from "./drawn/portrait";
import { Choice, Playback } from "./preview-controls";

const basis = {
	photo: "写真を参考にした姿",
	portrait: "肖像画を参考にした姿",
	memory: "広く知られた姿から再現",
	imagined: "想像による姿",
};
const expressions = {
	original: "登録時の表情",
	...Object.fromEntries(moods.map(({ label }) => [label, label])),
};
const motions = {
	idle: "立つ・まばたき",
	nod: "うなずく",
	talk: "会話のしぐさ",
	wave: "手を振る",
	walk: "歩く",
	run: "走る",
	rideWalk: "乗馬・常歩",
	rideTrot: "乗馬・速歩",
	rideCanter: "乗馬・駈歩",
	ride: "乗馬・襲歩",
};
const views = {
	body: "全身",
	bust: "胸から上",
	face: "顔",
	eyes: "目元",
	mouth: "口元",
};
const original: PortraitOptions = {
	expression: "original",
	motion: "idle",
	view: "bust",
	angle: 0,
	paused: true,
};
const weights = bodyDials.全体!.find(({ name }) => name === "weight")!;
const signed = (value: number) => (value > 0 ? "+" : "") + value.toFixed(1);
const shapeDials = [
	...lookDials
		.目元と口元!.filter(([name]) => name === "lidOpening")
		.map(([name, label, low, high]) => ({
			name,
			label,
			low,
			high,
			field: "look" as const,
		})),
	...[...faceDials.目!, ...faceDials.輪郭!, ...faceDials.あご!]
		.filter(({ name }) =>
			[
				"eyeWidth",
				"eyeUpper",
				"eyeLower",
				"eyeHood",
				"eyeTilt",
				"cheekFull",
				"jawWide",
				"chinLong",
			].includes(name),
		)
		.map((dial) => ({ ...dial, field: "face" as const })),
];
const hairSliders = hairDials
	.filter(([name]) =>
		[
			"full",
			"fringe",
			"part",
			"frontLift",
			"sweep",
			"frontCurl",
			"curlDirection",
		].includes(name),
	)
	.map(([name, label, low, high]) => ({
		name,
		label,
		low,
		high,
		field: "hair" as const,
	}));
const hairControls: Record<string, readonly string[]> = {
	messy: ["full", "fringe", "frontCurl", "curlDirection"],
	sidePart: ["full", "fringe", "part", "frontLift", "sweep", "frontCurl"],
};

type PortraitEdit = {
	outfit?: string;
	draft?: PortraitShape | null;
	saved?: PortraitShape | null;
	failed?: boolean;
};

const storageKey = (id: string) => `studio:portrait:${id}`;

function readSavedShape(id: string): PortraitShape | null {
	try {
		const raw = localStorage.getItem(storageKey(id));
		if (!raw) return null;
		const stored = JSON.parse(raw) as PortraitShape | null;
		const valid = (
			value: unknown,
			low: number,
			high: number,
		): value is number =>
			typeof value === "number" && value >= low && value <= high;
		const shape: PortraitShape = {};
		if (valid(stored?.age, YOUNGEST, 85)) shape.age = stored.age;
		if (valid(stored?.weight, weights.low, weights.high))
			shape.weight = stored.weight;
		for (const { field, name, low, high } of [...shapeDials, ...hairSliders]) {
			const value = stored?.[field]?.[name];
			if (valid(value, low, high)) (shape[field] ??= {})[name] = value;
		}
		return Object.keys(shape).length ? shape : null;
	} catch {
		return null;
	}
}

export function PortraitPreview({ person: profile }: { person: Profile }) {
	const host = useRef<HTMLDivElement>(null);
	const view = useRef<ReturnType<typeof openPortrait> | null>(null);
	const [failed, fail] = useState(false);
	const [options, set] = useState(original);
	const [edits, setEdits] = useState<Partial<Record<string, PortraitEdit>>>({});
	const edit = edits[profile.id];
	const outfit = edit?.outfit ?? "usual";
	const person = useMemo(() => {
		const other = profile.outfits?.find(({ label }) => label === outfit);
		return other ? { ...profile, portrait: other.portrait } : profile;
	}, [profile, outfit]);
	const restored = useMemo(() => readSavedShape(person.id), [person.id]);
	const saved = edit?.saved === undefined ? restored : edit.saved;
	const shape = edit?.draft === undefined ? saved : edit.draft;
	const dirty = shape !== saved;
	const model = useMemo(() => castOf(person.portrait ?? {}), [person.portrait]);
	const update = (to: PortraitEdit) =>
		setEdits((all) => ({
			...all,
			[person.id]: { ...all[person.id], ...to },
		}));
	const reshape = (to: PortraitShape) =>
		update({ draft: { ...shape, ...to }, failed: false });
	function save() {
		try {
			const key = storageKey(person.id);
			if (shape) localStorage.setItem(key, JSON.stringify(shape));
			else localStorage.removeItem(key);
			update({ saved: shape, draft: undefined, failed: false });
		} catch {
			update({ failed: true });
		}
	}
	const age = shape?.age ?? model.age;
	const weight = shape?.weight ?? model.body.weight ?? 0;
	const adjustableHair = hairSliders.filter(({ name }) =>
		hairControls[model.hair.kind]?.includes(name),
	);
	const sliders = (
		dials: ((typeof shapeDials)[number] | (typeof hairSliders)[number])[],
	) =>
		dials.map(({ name, label, low, high, field }) => {
			const base = model[field] as Partial<Record<string, number>>;
			const value = shape?.[field]?.[name] ?? base[name] ?? 0;
			return (
				<label className="portrait-angle" key={name}>
					<span>
						{label} <span aria-hidden="true">{value.toFixed(2)}</span>
					</span>
					<input
						type="range"
						min={low}
						max={high}
						step="0.01"
						value={value}
						onChange={(event) =>
							reshape({
								[field]: {
									...shape?.[field],
									[name]: event.currentTarget.valueAsNumber,
								},
							})
						}
					/>
				</label>
			);
		});
	useEffect(() => {
		const portrait = openPortrait(host.current!, () => fail(true));
		view.current = portrait;
		return () => portrait.close();
	}, []);
	useEffect(
		() => view.current?.show(person, shape ? { ...options, shape } : options),
		[person, options, shape],
	);
	return (
		<>
			<figure>
				<div
					ref={host}
					hidden={failed}
					role="img"
					aria-label={person.names[0] + "の姿"}
				/>
				<figcaption>
					{failed ? "姿を表示できません。" : basis[person.face]}
				</figcaption>
			</figure>
			{!failed && (
				<div className="portrait-controls" role="group" aria-label="表情と動き">
					<div className="settings-heading">
						<Playback
							paused={options.paused}
							onChange={(paused) => set({ ...options, paused })}
						/>
						<button
							type="button"
							onClick={() => {
								set(original);
								update({ draft: null, failed: false, outfit: "usual" });
							}}
						>
							<RotateCcw className="icon" />
							元に戻す
						</button>
					</div>
					{!!profile.outfits?.length && (
						<Choice
							label="衣装"
							choices={{
								usual: `通常の衣装（${profile.portrait.age}歳）`,
								...Object.fromEntries(
									profile.outfits.map(({ label }) => [label, label]),
								),
							}}
							value={outfit}
							onChange={(outfit: string) => update({ outfit })}
						/>
					)}
					<Choice
						label="表情"
						choices={expressions}
						value={options.expression}
						onChange={(expression) => set({ ...options, expression })}
					/>
					<Choice
						label="動き"
						choices={motions}
						value={options.motion}
						onChange={(motion) => set({ ...options, motion })}
					/>
					<Choice
						label="表示範囲"
						choices={views}
						value={options.view}
						onChange={(view) => set({ ...options, view })}
					/>
					<label className="portrait-angle">
						<span>
							角度 <span aria-hidden="true">{options.angle}°</span>
						</span>
						<input
							type="range"
							min="-90"
							max="90"
							step="5"
							value={options.angle}
							aria-valuetext={options.angle + "度"}
							onChange={(event) =>
								set({ ...options, angle: event.currentTarget.valueAsNumber })
							}
						/>
					</label>
					<label className="portrait-angle">
						<span>
							年代 <span aria-hidden="true">{age}歳</span>
						</span>
						<input
							type="range"
							min={YOUNGEST}
							max="85"
							value={age}
							aria-valuetext={age + "歳"}
							onChange={(event) =>
								reshape({ age: event.currentTarget.valueAsNumber })
							}
						/>
					</label>
					<label className="portrait-angle">
						<span>
							重量 <span aria-hidden="true">{signed(weight)}</span>
						</span>
						<input
							type="range"
							min={weights.low}
							max={weights.high}
							step="0.1"
							value={weight}
							aria-valuetext={signed(weight)}
							onChange={(event) =>
								reshape({ weight: event.currentTarget.valueAsNumber })
							}
						/>
					</label>
					<details className="portrait-shape">
						<summary>顔の調整</summary>
						<div>{sliders(shapeDials)}</div>
					</details>
					{adjustableHair.length > 0 && (
						<details className="portrait-shape">
							<summary>髪の調整</summary>
							<div>{sliders(adjustableHair)}</div>
						</details>
					)}
					<div className="portrait-save">
						<button
							className="tool"
							type="button"
							disabled={!dirty}
							onClick={save}
						>
							調整を保存
						</button>
						<p aria-live="polite">
							{edit?.failed
								? "ブラウザーに保存できませんでした。"
								: dirty
									? "未保存の変更"
									: saved
										? "このブラウザーに保存済み"
										: edit?.saved === null
											? "登録時の姿に戻しました"
											: ""}
						</p>
					</div>
				</div>
			)}
		</>
	);
}
