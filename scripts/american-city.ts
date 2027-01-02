/** Rebuild the fittings for the intersection. One checked, three-distance prop per file. */
import { join } from "node:path";
import {
	BoxGeometry,
	Color,
	CylinderGeometry,
	SphereGeometry,
	TorusGeometry,
	type BufferGeometry,
} from "three";
import { packed, ready, type Plain } from "./megacity/glb";
import { faultsOfPropFile } from "./models/check";
import { keep } from "./models/keep";
import { Stuff } from "../src/parts/models/read";
const TAU = Math.PI * 2;
const steel = 0x575655,
	black = 0x26292a,
	red = 0xb64832,
	yellow = 0xd69a44;

function shape(name: string, far: boolean) {
	const out: Plain = {
		position: [],
		normal: [],
		color: [],
		look: [],
		index: [],
	};
	const put = (
		g: BufferGeometry,
		tint: number,
		x: number,
		y: number,
		z: number,
		glow = 0,
	) => {
		const base = out.position.length / 3;
		const c = new Color(tint);
		g.translate(x, y, z);
		const { position, normal } = g.attributes;
		out.position.push(...position!.array);
		out.normal.push(...normal!.array);
		for (let k = 0; k < position!.count; k++) {
			out.color.push(...c.toArray().map((v) => Math.round(v * 255)), 0);
			out.look.push(16 * Stuff.paint + glow, 255, 0, 0);
		}
		for (const i of g.index!.array) out.index.push(i + base);
		g.dispose();
	};
	const box = (
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		tint: number,
		glow = 0,
	) => put(new BoxGeometry(w, h, d), tint, x, y, z, glow);
	const drum = (r: number, h: number, n = far ? 8 : 20) =>
		new CylinderGeometry(r, r, h, n);
	if (name === "fireplug") {
		for (const [y, r, h] of [
			[0.06, 0.197, 0.12],
			[0.43, 0.136, 0.64],
			[0.17, 0.159, 0.06],
			[0.73, 0.178, 0.06],
			[0.81, 0.164, 0.094],
			[0.964, 0.042, 0.09],
		] as const)
			put(drum(r, h), y > 0.9 ? steel : red, 0, y, 0);
		put(
			new SphereGeometry(
				0.164,
				far ? 8 : 24,
				far ? 4 : 10,
				0,
				TAU,
				0,
				Math.PI / 2,
			).scale(1, 0.67, 1),
			red,
			0,
			0.851,
			0,
		);
		for (const angle of [-Math.PI / 2, 0, Math.PI / 2]) {
			const y = angle ? 0.56 : 0.42;
			const nozzle = (
				r: number,
				h: number,
				d: number,
				tint: number,
				sides?: number,
			) =>
				put(
					drum(r, h, sides)
						.rotateX(Math.PI / 2)
						.rotateY(angle),
					tint,
					Math.sin(angle) * d,
					y,
					Math.cos(angle) * d,
				);
			nozzle(angle ? 0.083 : 0.104, 0.145, 0.168, red);
			nozzle(angle ? 0.09 : 0.108, 0.045, 0.24, steel, 10);
			nozzle(0.034, 0.038, 0.277, steel, 5);
			if (!far)
				for (let i = 0; i < 11; i++) {
					const t = i / 10,
						d = 0.235 - 0.11 * t;
					put(
						new TorusGeometry(0.014, 0.004, 4, 8).rotateY(
							angle + (i % 2) * 1.15,
						),
						steel,
						Math.sin(angle) * d + 0.061 * Math.cos(angle),
						y - 0.072 - 0.115 * Math.sin(Math.PI * t) - 0.11 * t,
						Math.cos(angle) * d - 0.061 * Math.sin(angle),
					);
				}
		}
		if (!far)
			for (let i = 0; i < 8; i++)
				put(
					drum(0.012, 0.024, 6),
					steel,
					0.157 * Math.sin((i * TAU) / 8),
					0.764,
					0.157 * Math.cos((i * TAU) / 8),
				);
	} else if (name === "signal") {
		box(0, 0.51, 0.104, 0.365, 1.02, 0.208, yellow);
		box(0, 0.51, 0.218, 0.322, 0.982, 0.025, black);
		for (let i = 0; i < 3; i++) {
			const y = 0.18 + i * 0.33;
			// The avenue has green. The shader swaps the red and green lamps of the cross street.
			put(
				drum(0.123, 0.025).rotateX(Math.PI / 2),
				[0x48a987, 0x6e5531, 0xe05d43][i]!,
				0,
				y,
				0.239,
				i === 1 ? 0 : 15,
			);
			if (!far) {
				put(
					new CylinderGeometry(
						0.124,
						0.137,
						0.205,
						18,
						1,
						true,
						-Math.PI * 0.55,
						Math.PI * 1.1,
					).rotateX(-Math.PI / 2),
					black,
					0,
					y,
					0.332,
				);
				for (const s of [-1, 1])
					box(s * 0.165, y, 0.132, 0.043, 0.075, 0.192, steel);
			}
		}
	} else {
		box(0, 0.26, 0.111, 0.54, 0.52, 0.222, yellow);
		box(0, 0.26, 0.229, 0.5, 0.48, 0.024, black);
		box(0, 0.52, 0.296, 0.56, 0.026, 0.18, steel);
		if (name === "crossing-go") {
			// A fixed white walking indication on the crossings parallel to the green traffic lights.
			const light = 0xe8ece6;
			const stroke = (
				x: number,
				y: number,
				u: number,
				v: number,
				w: number,
			) => {
				put(
					new BoxGeometry(Math.hypot(u - x, v - y) + 0.012, w, 0.016).rotateZ(
						Math.atan2(v - y, u - x),
					),
					light,
					(x + u) / 2,
					(y + v) / 2,
					0.25,
					15,
				);
			};
			put(
				drum(0.039, 0.016, 12).rotateX(Math.PI / 2),
				light,
				-0.028,
				0.422,
				0.25,
				15,
			);
			stroke(-0.018, 0.36, 0.014, 0.225, 0.075);
			stroke(-0.027, 0.335, -0.119, 0.254, 0.037);
			stroke(0.006, 0.34, 0.093, 0.306, 0.037);
			stroke(0.093, 0.306, 0.111, 0.229, 0.035);
			stroke(0.006, 0.228, -0.1, 0.078, 0.046);
			stroke(0.014, 0.234, 0.069, 0.171, 0.046);
			stroke(0.069, 0.171, 0.107, 0.069, 0.043);
		} else {
			const amber = 0xe08b52;
			box(0, 0.226, 0.25, 0.175, 0.145, 0.016, amber, 15);
			for (let i = 0; i < 4; i++)
				box(
					-0.067 + 0.045 * i,
					0.335,
					0.25,
					0.034,
					0.145 - 0.018 * Math.abs(i - 1),
					0.016,
					amber,
					15,
				);
			put(
				new BoxGeometry(0.043, 0.127, 0.016).rotateZ(0.56),
				amber,
				-0.099,
				0.238,
				0.25,
				15,
			);
		}
		if (!far)
			for (const s of [-1, 1])
				box(s * 0.255, 0.26, 0.27, 0.025, 0.5, 0.09, steel);
	}
	return out;
}

await ready();
for (const name of ["fireplug", "signal", "walk", "crossing-go"]) {
	const bytes = packed(
		name,
		{ near: shape(name, false), far: shape(name, true), pieces: [] },
		0.36,
	);
	const faults = await faultsOfPropFile(name, bytes);
	if (
		!keep(name, bytes, faults, {
			assets: join(import.meta.dir, "../src/parts/american-city/assets"),
			aside: join(
				import.meta.dir,
				"../verification-reports/american-city-2026-12-29/faulty",
			),
		})
	)
		process.exitCode = 1;
}
