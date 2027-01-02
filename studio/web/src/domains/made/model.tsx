/** The model of a chat: its picture, what can be changed of it, and what it reckons. */
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { written, type Param } from "@shared/made";
import { Choose } from "../../components/ui/choose";
import type { Maker } from "./maker";
import type { Room, Seen } from "./drawn/room";

export const useSeen = (room: Room) =>
	useSyncExternalStore(room.subscribe, room.now);

export function ModelPicture({ room }: { room: Room }) {
	const { state, why, against, read } = useSeen(room);
	const place = useRef<HTMLDivElement>(null);
	useEffect(() => room.mount(place.current!), [room]);
	return (
		<div className="room">
			<div
				className="picture-place model-picture"
				ref={place}
				role="img"
				aria-label={read.at(-1)?.caption || "模型"}
			>
				{state !== "ready" && (
					<div className="instead" role="status">
						{state === "failed" ? why : "模型を用意しています…"}
					</div>
				)}
				{state === "ready" && read.length > 0 && (
					<div className="model-captions" data-two={!!against}>
						{read.map(({ caption }, i) => (
							<p key={i}>
								{against && <b>{i ? "今の値" : "比べる相手"}</b>}
								{caption}
							</p>
						))}
					</div>
				)}
			</div>
		</div>
	);
}

/** What is to be seen of a model while it is being written, where nothing else is there yet. */
export function ModelComing({ maker }: { maker: Maker }) {
	const { plan } = useSyncExternalStore(maker.subscribe, maker.now);
	if (!plan?.core.length) return null;
	return (
		<div className="model-coming">
			<h3>{plan.title}</h3>
			<p>この模型で見えるようにする事</p>
			<ul>
				{[...plan.core, ...plan.shows].map((it) => (
					<li key={it}>{it}</li>
				))}
			</ul>
			{plan.values.length > 0 && (
				<p>変えられるようにする値：{plan.values.join("、")}</p>
			)}
		</div>
	);
}

export function ModelControls({
	room,
	maker,
	take,
	busy,
}: {
	room: Room;
	maker: Maker;
	/** Shows the better picture. */
	take: () => void;
	busy: boolean;
}) {
	const seen = useSeen(room);
	const { improving, better } = useSyncExternalStore(
		maker.subscribe,
		maker.now,
	);
	const { state, described, values, against, playing, t, why } = seen;
	if (!described) return <div className="model-controls" />;
	const off = state !== "ready";
	return (
		<div className="model-controls">
			<div className="transport">
				<button
					type="button"
					className="play primary"
					disabled={off}
					onClick={playing ? room.stop : room.play}
				>
					{playing ? (
						<Pause className="icon" aria-hidden="true" />
					) : (
						<Play className="icon" aria-hidden="true" />
					)}
					{playing ? "止める" : "動かす"}
				</button>
				<input
					type="range"
					aria-label="時刻（秒）"
					min={0}
					max={described.long}
					step={described.long / 200}
					value={t}
					disabled={off}
					onChange={(event) => room.to(Number(event.target.value))}
				/>
				<span className="clock">{t.toFixed(1)} 秒</span>
				<button
					type="button"
					className="icon-button"
					aria-label="視点を戻す"
					title="視点を戻す"
					disabled={off}
					onClick={() => room.look()}
				>
					<RotateCcw className="icon" aria-hidden="true" />
				</button>
			</div>
			{why && state === "ready" && (
				<p className="chat-state" role="status">
					{why}
				</p>
			)}
			{better?.of === seen.version && (
				<p className="model-better" role="status">
					絵を見やすくした版ができました。計算は同じです。
					<button
						type="button"
						className="small"
						disabled={busy}
						onClick={take}
					>
						見やすい版に替える
					</button>
				</p>
			)}
			<div className="model-values">
				<fieldset disabled={off}>
					<legend>変えられる値</legend>
					{Object.entries(described.params).map(([name, param]) => (
						<ValueOf
							key={name}
							param={param}
							value={values[name] ?? param.initial}
							onChoose={(value) => room.set({ [name]: value })}
						/>
					))}
					<div className="tools">
						<button
							type="button"
							className="small"
							aria-pressed={!!against}
							onClick={() => room.compare(against ? undefined : values)}
						>
							{against ? "並べるのをやめる" : "今の値と比べる"}
						</button>
						<button
							type="button"
							className="small"
							onClick={() => room.first()}
						>
							始めの値に戻す
						</button>
					</div>
				</fieldset>
				<Quantities seen={seen} />
			</div>
			<Cautions room={room} seen={seen} improving={improving} />
		</div>
	);
}

function ValueOf({
	param,
	value,
	onChoose,
}: {
	param: Param;
	value: number | string;
	onChoose: (value: number | string) => void;
}) {
	if ("of" in param)
		return (
			<Choose
				label={param.label}
				value={String(value)}
				options={param.of.map((it) => ({ ...it, value: String(it.value) }))}
				onChoose={(chosen) => {
					const one = param.of.find((it) => String(it.value) === chosen);
					if (one) onChoose(one.value);
				}}
			/>
		);
	const { label, unit, min, max, step } = param;
	const digits = (String(step).split(".")[1] ?? "").length;
	return (
		<div className="model-value">
			<span>{label}</span>
			<output>
				{Number(value).toFixed(digits)}
				{unit && ` ${unit}`}
			</output>
			<input
				type="range"
				aria-label={label}
				min={min}
				max={max}
				step={step}
				value={value}
				onChange={(event) => onChoose(Number(event.target.value))}
			/>
		</div>
	);
}

/** What it reckons: beside what it is compared with, where it is. */
function Quantities({ seen: { described, read, against } }: { seen: Seen }) {
	const now = read.at(-1);
	const other = against && read.length > 1 ? read[0] : undefined;
	return (
		<table className="model-quantities">
			<caption>計算した量</caption>
			{other && (
				<thead>
					<tr>
						<td />
						<th scope="col">比べる相手</th>
						<th scope="col">今の値</th>
					</tr>
				</thead>
			)}
			<tbody>
				{Object.entries(described!.quantities).map(([key, it]) => (
					<tr key={key}>
						<th scope="row">{it.label}</th>
						{[other, now].map(
							(one, i) =>
								one && (
									<td key={i}>
										{one.q[key] === undefined ? "–" : written(it, one.q[key])}
									</td>
								),
						)}
					</tr>
				))}
			</tbody>
		</table>
	);
}

function Cautions({
	room,
	seen: { described, model, doubts, wrong },
	improving,
}: {
	room: Room;
	seen: Seen;
	improving: boolean;
}) {
	const open = model?.plan.expects.filter(({ sure }) => sure !== "textbook");
	return (
		<div className="model-cautions">
			<p>
				AI が作った模型です。専門家は確かめていません。
				<button
					type="button"
					className="small"
					aria-pressed={wrong}
					onClick={() => room.say(!wrong)}
				>
					{wrong ? "「違う」の印を外す" : "この模型は違う"}
				</button>
				{improving && (
					<span role="status">絵が見やすいかを、別の AI が見ています…</span>
				)}
			</p>
			{doubts.map((it) => (
				<p key={it} className="model-doubt">
					数が怪しい所：{it}
				</p>
			))}
			<details>
				<summary>置いた仮定</summary>
				<ul>
					{described!.assumes.map((it) => (
						<li key={it}>{it}</li>
					))}
					{open?.map(({ change, effect, sure }) => (
						<li key={change + effect}>
							{change} → {effect}（
							{sure === "depends" ? "条件による" : "諸説ある"}）
						</li>
					))}
				</ul>
			</details>
		</div>
	);
}
