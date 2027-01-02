/** Pieces that cars have whichever way their bodies are made. */
import {
	block,
	boxed,
	cornered,
	line,
	post,
	rounds,
	spun,
	swept,
	type Solid,
} from "../solid";
import { unit, type V } from "../vector";
import type { Add, Joined, Part } from "./kit";
import { box, set } from "./panels";
import { wheeled, type WheelName } from "./wheels";

/** A round lamp in its ring, or one so many times as high as it is wide; `far`: half its width. */
export function roundLamp(
	to: { ring: Solid; bowl: Solid; lit: Solid; cover: Solid },
	far: number,
	at: V,
	way: V,
	tall = 1,
) {
	const [ring, bowl, lit, cover] = [box(), box(), box(), box()];
	spun(
		ring,
		rounds(
			[
				[far * 0.8, -0.03],
				[far * 0.86, 0.024, 0.006],
				[far, 0.02, 0.008],
				[far, -0.03],
			].reverse() as [number, number, number?][],
		),
		28,
	);
	spun(
		bowl,
		rounds([
			[far * 0.82, -0.012],
			[0, -0.012],
		]),
		28,
	);
	spun(
		lit,
		rounds([
			[far * 0.5, -0.01],
			[far * 0.46, 0.006, 0.008],
			[0, 0.012],
		]),
		20,
	);
	spun(
		cover,
		rounds([
			[far * 0.84, 0],
			[far * 0.6, 0.02],
			[0, 0.03],
		]),
		24,
	);
	for (const [out, piece] of [
		[to.ring, ring],
		[to.bowl, bowl],
		[to.lit, lit],
		[to.cover, cover],
	] as const) {
		for (let i = 2; i < piece.position.length; i += 3)
			piece.position[i]! *= tall;
		set(out, piece, at, way, [0, 1, 0]);
	}
}
/** A seat for one or a bench: the middle of its cushion's upper side, how wide it is, and how high its back; `rests`: for the heads. */
export function seated(
	seats: Solid,
	[x, sit, z]: V,
	wide: number,
	high: number,
	rests = true,
) {
	block(
		seats,
		[x - wide / 2, sit - 0.13, z - 0.25],
		[x + wide / 2, sit + 0.02, z + 0.27],
		0.04,
	);
	const piece = box();
	boxed(
		piece,
		cornered(wide, 0.13, 0.05, 3),
		rounds([
			[-0.03, 0],
			[0, 0.03, 0.02],
			[-0.03, high * 0.9],
			[-0.06, high],
		]),
	);
	set(seats, piece, [x, sit - 0.06, z - 0.24], unit([0, 1, -0.32]));
	if (!rests) return;
	const rest = box();
	boxed(
		rest,
		cornered(0.25, 0.09, 0.035, 3),
		rounds([
			[-0.02, 0],
			[0, 0.02, 0.02],
			[0, 0.13, 0.02],
			[-0.02, 0.15],
		]),
	);
	for (const s of wide > 0.8 ? [-0.32, 0.32] : [0])
		set(
			seats,
			rest,
			[x + s * wide, sit - 0.06 + high * 0.97, z - 0.24 - high * 0.31],
			unit([0, 1, -0.2]),
		);
}
/** A wheel to steer by, that looks to whoever sits behind it. */
export function steering(wheel: Solid, at: V, look: V, far = 0.18) {
	const ring = Array.from({ length: 25 }, (_, k): V => {
		const t = (k / 24) * Math.PI * 2;
		return [far * Math.cos(t), 0, far * Math.sin(t)];
	});
	const rim = box();
	swept(rim, line(ring, 4), [0.026, 0.026], { rows: 24, sides: 6 });
	post(rim, [0.01 - far, 0, 0], [far - 0.01, 0, 0], [0.025, 0.025], {
		sides: 6,
		bevel: 0,
	});
	post(rim, [0, -0.2, 0], [0, 0.01, 0], [0.07, 0.06], { sides: 8, bevel: 0 });
	set(wheel, rim, at, unit(look));
}

export type Mounted = {
	kind: WheelName;
	/** Half as high as it is, how wide, and how much of it the rim takes. */
	round: number;
	wide: number;
	share: number;
	/** Two on each side. */
	twin?: boolean;
	/** How far out its middle is, and where along the car. */
	out: number;
	z: number;
	/** 0: to be seen from afar. */
	detail: number;
};
/** A wheel on either side, each on its joint. */
export function wheelsOn(
	add: Add,
	joints: Joined[],
	name: string,
	{ kind, round, wide, share, twin = false, out, z, detail }: Mounted,
) {
	const { stuff = "alu", ...own } = wheeled(
		kind,
		round,
		wide,
		share,
		twin,
		detail < 1,
	);
	for (const s of [1, -1]) {
		const joint = `${name}.${s > 0 ? "L" : "R"}`;
		const at: V = [s * out, round, z];
		joints.push({
			name: joint,
			at,
			about: [1, 0, 0],
			most: Math.PI * 2,
			roll: true,
		});
		for (const [piece, of] of [
			["tyre", "rubber"],
			["rim", stuff],
			["cap", "chrome"],
			["dark", "dark"],
		] as const) {
			const shape = box();
			set(shape, own[piece], at, [s, 0, 0], [0, Math.cos(0.4), Math.sin(0.4)]);
			add(`${joint} ${piece}`, of, shape, joint);
		}
	}
}
/** How large all of it is, but for the mirrors and a spare wheel, and how many triangles it has. */
export function measured(parts: readonly Part[]) {
	const low = [Infinity, Infinity, Infinity];
	const high = [-Infinity, -Infinity, -Infinity];
	let faces = 0;
	for (const { shape, name } of parts) {
		faces += shape.index.length / 3;
		if (/^(mirror|spare|stop)/.test(name)) continue;
		for (const [i, x] of shape.position.entries()) {
			low[i % 3] = Math.min(low[i % 3]!, x);
			high[i % 3] = Math.max(high[i % 3]!, x);
		}
	}
	return {
		faces,
		low: low as unknown as V,
		high: high as unknown as V,
		size: high.map((x, k) => x - low[k]!) as unknown as V,
	};
}
