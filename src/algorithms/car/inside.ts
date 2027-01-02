/** What is in its cabin: seats, a dashboard and a wheel to steer by. */
import { block } from "../solid";
import { mix, smooth } from "../vector";
import { seated, steering } from "./fittings";
import type { Frame } from "./frame";
import type { Add } from "./kit";
import { box } from "./panels";

export function inside(f: Frame, put1: Add) {
	const { v } = f;
	const [seats, dash, wheel] = [box(), box(), box()];
	const floor = f.clear + 0.06;
	const sit = Math.min(
		f.belt - 0.3,
		floor + mix(0.2, 0.42, smooth(1.2, 1.8, v.high)),
	);
	const w = f.half - 0.17;
	const zd = f.a - (f.over ? 0.12 : 0.3);
	// (It ends behind the nose, which may lean back over it.)
	const ahead = Math.min(
		f.a + (f.over ? 0 : 0.04),
		f.zf - f.bow - f.nosed - 0.06,
	);
	block(
		dash,
		[-w, f.belt - 0.26, Math.min(zd, ahead) - 0.12],
		[w, f.belt - 0.07, ahead],
		0.04,
	);
	block(
		dash,
		[-0.1, floor, zd - 0.6],
		[0.1, sit + 0.02, zd - 0.05],
		Math.min(0.03, (sit + 0.02 - floor) * 0.45),
	);
	const seat = (x: number, z: number, wide: number, high: number) =>
		seated(seats, [x, sit, z], wide, high);
	const up = Math.min(0.56, f.high - sit - 0.32);
	// (In a short cab they stand closer to the dashboard, and not out of its back.)
	const z1 = Math.max(
		zd - (f.over ? 0.42 : 0.62),
		(f.loaded ? f.end : f.d) + 0.34 + up * 0.45,
	);
	const x = w * 0.5;
	seat(x, z1, w * 0.72, up);
	seat(-x, z1, w * 0.72, up);
	const rows = Math.floor((z1 - (f.d + 0.62)) / 0.85);
	for (let k = 1; k <= Math.min(2, rows); k++) {
		const z = z1 - 0.85 * k;
		// (Where the rear window comes down, a seat is as low as it leaves room for.)
		const behind = z - 0.4 - up * 0.31;
		const roof =
			behind > f.roof.d
				? f.high - f.fall
				: mix(
						f.belt,
						f.high - f.fall,
						(behind - f.d) / Math.max(0.05, f.roof.d - f.d),
					);
		const high = Math.min(up, roof - sit - 0.2);
		if (v.panes === "all" && high > 0.24) seat(0, z, w * 1.75, high);
	}
	// (On the right, as where one drives on the left.)
	steering(wheel, [-x, f.belt - 0.03, zd - 0.2], [0, 0.5, -0.86]);
	put1("seats", "seat", seats);
	put1("dash", "trim", dash);
	put1("steering wheel", "trim", wheel);
}
