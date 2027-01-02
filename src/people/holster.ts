/** A leather belt and a holster at the performer's right hip. */
import { Matrix4, Vector3 } from "three";
import { pistol } from "../things/pistol";
import { swatch } from "./extras-art";
import { builder, mixed } from "./extras-mesh";
import { away, type Over } from "./over-body";
import type { Piece } from "./piece";
import { lies, strap } from "./straps";

const station = -57;
const up = new Vector3(0, 1, 0);
const outward = (angle: number) => {
	const turn = (angle * Math.PI) / 180;
	return new Vector3(Math.sin(turn), 0, Math.cos(turn));
};

export const westernProp = { like: "single-action-army", long: 0.25 } as const;

/** The belt and the prop use the same leather mount, whether the prop is part of the costume or animated. */
export function holsterFit(over: Over) {
	const hip = over.joint("hips");
	const high = hip.y + 0.24 * (over.joint("spine_3").y - hip.y);
	const on = lies(over, 0.008);
	const atBelt = (angle: number) =>
		away(
			over,
			angle,
			0.008 +
				Math.max(
					...[-0.019, 0, 0.019].map((rise) =>
						over.trunk.out(high + rise, angle),
					),
				),
			high,
		);
	const out = outward(station);
	const across = outward(station + 90);
	const mount = atBelt(station);
	mount.addScaledVector(out, 0.022).addScaledVector(up, -0.031);
	const rise = up.clone().addScaledVector(across, -0.095).normalize();
	const side = new Vector3().crossVectors(rise, out);
	const pouch = (x: number, y: number, z: number) =>
		mount
			.clone()
			.addScaledVector(side, x)
			.addScaledVector(rise, y)
			.addScaledVector(out, z);
	return {
		high,
		on,
		atBelt,
		out,
		pouch,
		prop([barrel, centre]: readonly [number, number, number]) {
			return new Matrix4()
				.makeBasis(side.clone().negate(), out, rise)
				.setPosition(pouch(barrel, -0.075, -centre));
		},
	};
}

export function holster(over: Over, colour: string, filled: boolean): Piece[] {
	const { high, on, atBelt, out, pouch, prop: place } = holsterFit(over);
	const bind = over.rigid([["hips", 1]]);
	const leather = builder();
	const colours = swatch([
		colour,
		mixed(colour, "#201712", 0.62),
		mixed(colour, "#d1af82", 0.58),
		"#ac8858",
	]);
	const turns = Array.from({ length: 60 }, (_, n) => n * 6);
	const belt = turns.map(atBelt);
	strap(leather, belt, turns.map(outward), 0.041, {
		bind,
		uv: () => colours.at(0),
		loop: true,
	});
	const buckle = on(0, high).setZ(belt[0]!.z + 0.009);
	const corners = [
		[-0.024, -0.013],
		[0.024, -0.013],
		[0.024, 0.013],
		[-0.024, 0.013],
	].map(([x, y]) => buckle.clone().add(new Vector3(x, y, 0)));
	leather.tube(corners, 0.0031, 6, {
		bind,
		loop: true,
		uv: () => colours.at(3),
	});
	leather.tube(
		[corners[0]!.clone().lerp(corners[3]!, 0.5), buckle],
		0.0023,
		6,
		{
			bind,
			uv: () => colours.at(3),
		},
	);

	strap(
		leather,
		[
			on(station, high + 0.024),
			on(station, high + 0.019).addScaledVector(out, 0.01),
			pouch(-0.017, 0.025, -0.012),
			pouch(-0.017, -0.045, -0.011),
		],
		[out, out, out, out],
		0.047,
		{ bind, uv: () => colours.at(0) },
	);
	const stations = [
		[-0.207, -0.003, 0.003, 0.003],
		[-0.199, -0.003, 0.023, 0.014],
		[-0.165, -0.003, 0.026, 0.015],
		[-0.096, -0.011, 0.036, 0.02],
		[-0.034, -0.018, 0.048, 0.023],
		[0, -0.018, 0.049, 0.023],
		[-0.002, -0.018, 0.045, 0.019],
		[-0.04, -0.018, 0.044, 0.018],
		[-0.044, -0.018, 0.002, 0.002],
	] as const;
	const rows = stations.map(([y, x, wide, deep], i) =>
		Array.from({ length: 16 }, (_, n) => {
			const angle = (n * Math.PI) / 8;
			const c = Math.cos(angle);
			return pouch(
				x + wide * c,
				y + (i > 3 ? 0.012 * c : 0),
				deep * Math.sin(angle),
			);
		}),
	);
	leather.loft(rows, {
		closed: true,
		bind,
		uv: (i) => colours.at(i > 5 ? 1 : 0),
	});
	for (const n of [2, 6])
		leather.tube(
			rows
				.slice(1, 6)
				.map((row) => row[n]!.clone().addScaledVector(out, 0.001)),
			0.0011,
			5,
			{ bind, uv: () => colours.at(2), line: 0.3 },
		);
	const pieces = [over.piece(leather, "holster", colours.art)];
	if (!filled) return pieces;

	const prop = pistol(westernProp);
	const hips = bind()[0]![0];
	const inPouch = place(prop.uses!.aim!.at);
	const corner = new Vector3();
	const transformed = (values: Float32Array, direction: boolean) => {
		const result = new Float32Array(values.length);
		for (let i = 0; i < result.length; i += 3) {
			corner.fromArray(values, i);
			if (direction) corner.transformDirection(inPouch);
			else corner.applyMatrix4(inPouch);
			corner.toArray(result, i);
		}
		return result;
	};
	const swatches = swatch(["#393942", "#8a5e43"]);
	for (const { name, shape } of prop.parts) {
		const uv = swatches.at(name === "metal" ? 0 : 1);
		const count = shape.position.length / 3;
		pieces.push({
			name: `holstered-pistol-${name}`,
			at: transformed(shape.position, false),
			normal: transformed(shape.normal, true),
			index: shape.index,
			uv: Float32Array.from({ length: count * 2 }, (_, i) => uv[i % 2]!),
			of: Uint8Array.from({ length: count * 4 }, (_, i) => (i % 4 ? 0 : hips)),
			hold: Uint8Array.from({ length: count * 4 }, (_, i) => (i % 4 ? 0 : 255)),
			art: swatches.art,
		});
	}
	return pieces;
}
