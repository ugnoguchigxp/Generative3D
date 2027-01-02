import { Link } from "@tanstack/react-router";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
	carTrial,
	initial,
	truckPose,
	type Options,
	type Vehicle,
} from "@shared/stage/simulation";
import { StudioHeader } from "../components/studio-header";
import { openSimulation } from "../domains/stage/drawn/simulation";

function Choices<T extends string>({
	label,
	items,
	secondRow,
	value,
	choose,
}: {
	label: string;
	items: readonly (readonly [T, string])[];
	secondRow?: readonly (readonly [T, string])[];
	value: T;
	choose: (key: T) => void;
}) {
	return (
		<fieldset className="grid gap-2">
			<legend className="mb-2 font-semibold">{label}</legend>
			<div className="grid gap-1 rounded-lg border border-border bg-page p-1">
				{[items, secondRow].map((row) => row && (
					<div className="flex gap-1" key={row[0]![0]}>
				{row.map(([key, title]) => (
					<button
						key={key}
						type="button"
						aria-pressed={key === value}
						className="min-h-9 flex-auto rounded-md text-muted hover:text-ink aria-pressed:bg-raised aria-pressed:font-bold aria-pressed:text-chosen"
						onClick={() => choose(key)}
					>
						{title}
					</button>
				))}
					</div>
				))}
			</div>
		</fieldset>
	);
}

function VehicleView({ vehicle }: { vehicle: Vehicle }) {
	const isForklift = vehicle === "forklift";
	const title = isForklift ? "フォークリフト" : "4輪ラジコン";
	const end = isForklift ? 6 : 3;
	const [options, setOptions] = useState(initial);
	const [status, setStatus] = useState<"loading" | "ready" | "error">(
		"loading",
	);
	const [playing, play] = useState(false);
	const host = useRef<HTMLDivElement>(null);
	const view = useRef<Awaited<ReturnType<typeof openSimulation>>>(undefined);
	const { time, camera, height, loaded, direction, friction } = options;
	useEffect(() => {
		const controller = new AbortController();
		openSimulation(host.current!, vehicle, controller.signal)
			.then((layer) => {
				if (!layer || controller.signal.aborted) return;
				view.current = layer;
				setStatus("ready");
			})
			.catch(() => {
				if (!controller.signal.aborted) setStatus("error");
			});
		return () => {
			controller.abort();
			view.current = undefined;
		};
	}, [vehicle]);
	useEffect(() => {
		view.current?.show(options);
	}, [options, status]);
	const start = useRef(0);
	useEffect(() => {
		if (!playing) return;
		let frame: number;
		const draw = (now: number) => {
			const time = Math.min(end, Math.max(0, (now - start.current) / 1000));
			setOptions((old) => ({ ...old, time }));
			if (time === end) play(false);
			else frame = requestAnimationFrame(draw);
		};
		frame = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(frame);
	}, [playing, end]);
	function change(settings: Partial<Options>) {
		setOptions((old) => ({ ...old, ...settings }));
	}
	function toggle() {
		start.current = performance.now() - (time === end ? 0 : time * 1000);
		play(!playing);
	}
	const metrics = isForklift
		? [
				["前輪軸の移動距離", time.toFixed(2) + " m"],
				["旋回角", Math.round((truckPose(time).heading * 180) / Math.PI) + "°"],
			]
		: carMetrics(options);
	return (
		<main className="studio-menu pb-6">
			<StudioHeader title={title}>
				<Link to="/simulations" className="ml-auto text-xs sm:text-sm">
					車両を選ぶ
				</Link>
			</StudioHeader>
			<div className="grid items-start gap-5 pt-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:pt-6">
				<section
					className="overflow-hidden rounded-xl border border-border bg-surface"
					aria-label="走行の再生"
				>
					<div className="relative h-[clamp(16rem,45dvh,34rem)] lg:h-[clamp(25rem,63dvh,50rem)]">
						<div className="absolute inset-0" ref={host} />
						{status !== "ready" && (
							<p
								className="absolute inset-0 grid place-content-center bg-raised p-6 text-center"
								role="status"
							>
								{status === "error"
									? "3D表示を開けませんでした。通信とWebGL 2の設定を確認して再読み込みしてください。"
									: "車両を読み込んでいます…"}
							</p>
						)}
					</div>
					<div className="flex flex-wrap items-center gap-3 border-t border-border p-3 sm:p-4">
						<button
							type="button"
							className="tool primary min-h-10"
							disabled={status !== "ready"}
							onClick={toggle}
						>
							{playing ? <Pause className="icon" /> : <Play className="icon" />}
							{playing ? "一時停止" : time === end ? "もう一度" : "再生"}
						</button>
						<input
							aria-label="再生位置"
							className="min-w-16 flex-1"
							type="range"
							min={0}
							max={end}
							step={0.01}
							value={time}
							onChange={(event) => {
								play(false);
								change({ time: event.currentTarget.valueAsNumber });
							}}
						/>
						<span className="text-sm tabular-nums">
							{time.toFixed(2)} / {end} 秒
						</span>
						<button
							type="button"
							className="icon-button"
							title="初期設定に戻す"
							aria-label="初期設定に戻す"
							onClick={() => {
								play(false);
								setOptions(initial);
								view.current?.reset();
							}}
						>
							<RotateCcw className="icon" />
						</button>
					</div>
					<dl className="grid grid-cols-2 divide-x divide-border border-t border-border py-3 text-center">
						{metrics.map(([name, value]) => (
							<div key={name}>
								<dt className="text-xs text-muted">{name}</dt>
								<dd className="mt-1 text-lg font-medium tabular-nums text-chosen">
									{value}
								</dd>
							</div>
						))}
					</dl>
				</section>
				<aside
					className="grid gap-5 rounded-xl border border-border bg-surface p-4 lg:p-5"
					aria-label="走行条件"
				>
					<Choices<Options["camera"]>
						label="視点"
						items={[
							["orbit", "追いかける"],
							["driver", "運転席"],
							...(isForklift ? [] : [["onboard", "車載"] as const]),
						]}
						secondRow={[
							["above", "真上"],
							["side", "真横"],
							["front", "正面"],
							["rear", "背後"],
						]}
						value={camera}
						choose={(camera) => change({ camera })}
					/>
					{isForklift ? (
						<>
							<Choices
								label="積荷"
								items={[
									["loaded", "あり"],
									["empty", "なし"],
								]}
								value={loaded ? "loaded" : "empty"}
								choose={(key) => change({ loaded: key === "loaded" })}
							/>
							<label className="grid gap-2">
								<span className="flex justify-between font-semibold">
									{loaded ? "パレット底面の高さ" : "フォーク上面の高さ"}
									<span className="tabular-nums text-chosen">
										{(height + (loaded ? 0 : 0.1)).toFixed(2)} m
									</span>
								</span>
								<input
									type="range"
									min="0"
									max="2"
									step="0.05"
									value={height}
									onChange={(event) =>
										change({ height: event.currentTarget.valueAsNumber })
									}
								/>
							</label>
						</>
					) : (
						<>
							<Choices
								label="進路"
								items={[
									["left", "左折"],
									["straight", "直進"],
									["right", "右折"],
								]}
								value={direction}
								choose={(direction) => change({ direction })}
							/>
							<Choices
								label="摩擦係数"
								items={[
									["0.8", "0.8"],
									["0.35", "0.35"],
								]}
								value={friction}
								choose={(friction) => change({ friction })}
							/>
						</>
					)}
					<div className="space-y-2 border-t border-border pt-4 text-[0.8125rem] leading-relaxed text-muted">
						<p>
							{isForklift
								? "Kakudoの通路幅3.5 mの例です。破線は前輪軸の中央が通る経路、方眼は1 mです。"
								: "MuJoCoで計算した1 kgの模型です。破線は車体の中心が通る経路、方眼は10 cmです。"}
						</p>
						<p>
							{isForklift
								? "積荷と棚の位置関係を見るための再生です。接触や転倒の判定は含みません。"
								: "1.2秒からカメラ台が左に回ります。実機の測定値は使用していません。"}
						</p>
						{camera === "orbit" && (
							<p>ドラッグで回転、ホイールやピンチで拡大できます。</p>
						)}
						{camera === "driver" && (
							<p>
								{isForklift
									? "目の高さは床から約1.64 mと仮定しています。積荷の高さを変えると前方の見え方が変わります。"
									: "運転席は車体の正面を向く仮想の視点です。「車載」でカメラ台の向きを確認できます。"}
							</p>
						)}
					</div>
				</aside>
			</div>
		</main>
	);
}

function carMetrics(options: Options) {
	const { forward, left } = carTrial(options);
	return [
		["出発点から前方", Math.round(forward) + " mm"],
		[
			"出発点から横方向",
			(Math.round(left) === 0 ? "" : left > 0 ? "左 " : "右 ") +
				Math.abs(Math.round(left)) +
				" mm",
		],
	];
}
export function ForkliftView() {
	return <VehicleView vehicle="forklift" />;
}
export function CarView() {
	return <VehicleView vehicle="rc-car" />;
}
