import { operations } from "../core/protocol";
import type { Domain } from "../core/session";

const directions = ["left", "straight", "right"] as const;
const steering = { left: 0.25, straight: 0, right: -0.25 };
const label = { left: "左折", straight: "直進", right: "右折" };
export type Drive = {
	topic: "drive";
	direction: (typeof directions)[number];
	friction: "0.8" | "0.35";
	time: number;
};
const op = operations<Drive>();
export const drive = {
	initial: (): Drive => ({
		topic: "drive",
		direction: "straight",
		friction: "0.8",
		time: 0,
	}),
	commands: {
		direction: op.choice(
			"進路。左折 left、直進 straight、右折 right",
			directions,
			(m, direction) => (m.direction === direction ? m : { ...m, direction }),
		),
		friction: op.choice(
			"床と車輪の摩擦係数。標準 0.8、低摩擦 0.35",
			["0.8", "0.35"] as const,
			(m, friction) => (m.friction === friction ? m : { ...m, friction }),
		),
	},
};

// One sample per 100 ms, millimetres and milliradians. Never blend different trials.
export function recordedDrive(
	records: { steer: number; friction: number; track: number[][] }[],
) {
	function track(m: Drive) {
		const test = records.find(
			(r) =>
				r.steer === steering[m.direction] && r.friction === Number(m.friction),
		);
		if (!test) throw Error("この条件の走行記録がありません。");
		return test.track;
	}
	function sample(m: Drive) {
		const points = track(m);
		const t = m.time * 10,
			i = Math.floor(t);
		const a = points[i]!,
			b = points[i + 1] ?? a;
		const value = (k: number) => a[k]! + (b[k]! - a[k]!) * (t - i);
		return {
			forward: value(0),
			left: value(1),
			yaw: value(2) / 1000,
			frontLeft: value(3) / 1000,
			frontRight: value(4) / 1000,
			pan: value(5) / 1000,
		};
	}
	function location(m: Drive) {
		const { forward, left } = sample(m);
		const side = Math.round(left);
		return `前方 ${Math.round(forward)} mm・${side === 0 ? "横ずれ" : side < 0 ? "右" : "左"} ${Math.abs(side)} mm`;
	}
	const condition = (m: Drive) =>
		`${label[m.direction]}・摩擦係数 ${m.friction}`;
	const domain: Domain<Drive> = {
		...drive,
		at: (m, time) => ({ ...m, time }),
		timeline: (m) => ({
			position: m.time,
			end: 3,
			step: 0.01,
			loop: false,
			rate: 1,
			format: (t) => t.toFixed(2) + "秒",
		}),
		context: (m) => condition(m) + "・" + m.time.toFixed(2) + "秒",
		summary: (m) => condition(m) + "　" + location(m),
		describe(m, focus) {
			const result = `この4輪車の模型では、${condition(m)}のとき、3秒後の車体中心は出発点から${location({ ...m, time: 3 })}です。`;
			return focus === "result"
				? result
				: result +
						"\n" +
						(m.direction === "straight"
							? "前輪をまっすぐに保ちます。"
							: "0.6秒から前輪を切ります。摩擦を変えて、同じ操舵に対する曲がり方を比べられます。") +
						"1.2秒からカメラ台を左に回します。";
		},
		playText: (m) => condition(m) + "の走行を3秒間再生します。",
		unavailable: "走行記録がありません。",
		clarify: "進路か、床と車輪の摩擦係数を指定してください。",
		unsupported: "左折・直進・右折と、摩擦係数0.8・0.35を比べられます。",
	};
	return { track, sample, domain };
}
