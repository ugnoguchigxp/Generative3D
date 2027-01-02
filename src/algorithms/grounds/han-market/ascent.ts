import { ascent, city } from "./city";
import { sides } from "./index";
import { Kit, beam, dye, stone, wood } from "./kit";
const brick = dye(0x766559, "brick");
const earth = dye(0xa67c51, "plaster", 44);
const { height } = city;
const { x, half, top, landing, steps, tread, ramp } = ascent;

/** Build both access paths from the same treads and landings used by the walker. */
export function approaches() {
	const k = new Kit();
	for (const side of sides) {
		const f = k.local(x, 0, side * top, side === 1 ? 0 : Math.PI);
		const d = top - landing,
			len = side > 0 ? ramp : tread * steps;
		// The crosswise landing reaches through a gap in the inner coping.
		const lip = city.x - city.crest - x;
		k.block(
			brick,
			x + (lip - half) / 2,
			height / 2,
			side * (top - d / 2),
			lip + half + 0.04,
			height,
			d,
		);
		for (const i of sides) {
			const z = side * (top - d / 2) + i * (d / 2 - 0.09);
			k.block(
				brick,
				x + lip / 2 + half / 2,
				height + 0.26,
				z,
				lip - half,
				0.52,
				0.18,
			);
			k.block(
				stone,
				x + lip / 2 + half / 2,
				height + 0.55,
				z,
				lip - half,
				0.09,
				0.22,
			);
		}
		f.block(brick, 0, height + 0.29, -d + 0.09, 2 * half, 0.58, 0.18);
		f.block(stone, 0, height + 0.6, -d + 0.09, 2 * half, 0.1, 0.24);
		if (side > 0) {
			f.face(
				stone,
				[-half, 0, len],
				[half, 0, len],
				[half, height, 0],
				[-half, height, 0],
			);
			for (let n = 1; n < ramp; n++) {
				const y = height * (1 - n / ramp);
				f.block(brick, 0, y, n, 2 * half - 0.24, 0.026, 0.085);
			}
		} else {
			for (let n = 0; n < steps; n++) {
				const y = height * (1 - n / steps),
					t = (n + 0.5) * tread;
				f.block(brick, 0, y - 0.205, t, 2 * half - 0.1, 0.34, tread);
				f.block(stone, 0, y - 0.026, t, 2 * half, 0.052, tread);
			}
		}
		for (const i of sides) {
			const u = i * half;
			f.face(earth, [u, 0, 0], [u, 0, len], [u, 0.001, len], [u, height, 0]);
			const edge = u - 0.086 * i;
			f.rod(brick, [edge, height + 0.06, 0], [edge, 0.06, len], 0.18, 0.27);
			f.rod(wood, [edge, height + 0.88, 0], [edge, 0.88, len], 0.115);
			f.rod(beam, [edge, height + 0.41, 0], [edge, 0.41, len], 0.073);
			const count = Math.ceil(len / 2);
			for (let j = 0; j <= count; j++) {
				const t = j / count,
					y = height * (1 - t);
				f.block(beam, edge, y + 0.43, len * t, 0.133, 1.06, 0.133);
				f.block(stone, edge, y + 0.97, len * t, 0.159, 0.071, 0.159);
			}
		}
		f.block(brick, -side * (half - 0.09), height + 0.27, -d / 2, 0.18, 0.54, d);
		f.block(
			stone,
			-side * (half - 0.09),
			height + 0.57,
			-d / 2,
			0.24,
			0.081,
			d,
		);
	}
	return k.part;
}
