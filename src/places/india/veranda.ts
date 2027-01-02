import type { Build, XYZ } from "./builder";
const ochre = 0xe2c18f,
	iron = 0x343833;
const cloth = [0xb45540, 0xd8aa52, 0x266462, 0xe9dec1, 0x6f3543, 0x404b68];

/** A semicircular transom over an opening, with radial muntins. */
export function fanlight(
	b: Build,
	x: number,
	y: number,
	z: number,
	w: number,
	h: number,
	c: number,
) {
	b.piece("fan", 0x453828, [x, y, z], [w, h, 0.045]);
	b.piece("arch", c, [x, y, z + 0.047], [w + 0.175, h + 0.082, 0.113]);
	const end = (a: number): XYZ => [
		x + Math.cos(a) * w * 0.5,
		y + Math.sin(a) * h,
		z + 0.067,
	];
	for (let i = 1; i < 8; i++)
		b.between(c, [x, y, z + 0.067], end((Math.PI * i) / 8), 0.019);
	b.box(c, x, y, z + 0.054, w + 0.22, 0.073, 0.153);
}
export function gallery(
	b: Build,
	w: number,
	y: number,
	timber: number,
	form: number,
) {
	const n = Math.round(w / 0.392);
	for (let j = 0; j < n; j++) {
		const x = w * ((j + 0.5) / n - 0.5);
		if (form === 0) {
			b.pole(timber, x, y + 0.608, 0.93, 0.048, 0.886);
			b.piece("column", timber, [x, y + 0.517, 0.93], [0.184, 0.358, 0.184]);
			for (const h of [0.356, 0.753, 0.943])
				b.pole(ochre, x, y + h, 0.93, 0.081, 0.056);
		} else {
			b.box(iron, x, y + 0.612, 0.93, 0.025, 0.868, 0.043);
			b.piece("link", iron, [x, y + 0.625, 0.932], [0.307, 0.617, 0.29]);
			b.piece("link", iron, [x, y + 0.628, 0.934], [0.248, 0.304, 0.253]);
			b.box(
				form === 1 ? timber : ochre,
				x,
				y + 0.622,
				0.96,
				0.096,
				0.096,
				0.042,
				[0, 0, 0.785],
			);
		}
	}
	for (const h of [0.205, 0.273, 0.984, 1.052])
		b.box(timber, 0, y + h, 0.93, w, 0.052, 0.123);
	// Dividing brackets and the small tooth mouldings beneath the cantilever.
	for (let j = 1; j < n; j += 3) {
		const x = w * (j / n - 0.5);
		b.between(timber, [x, y - 0.61, 0.036], [x, y - 0.133, 0.856], 0.05, 0.099);
		b.box(timber, x, y - 0.189, 0.463, 0.118, 0.144, 0.882);
	}
}
export function washing(b: Build, x: number, z: number, yaw: number) {
	b.at(x, 0, z, yaw, () => {
		const sag = (x: number) => 3.97 + 0.042 * x * x;
		for (const s of [-1, 1]) b.pole(iron, 3 * s, 3.763, 0, 0.034, 1.24);
		for (let i = -12; i < 12; i++) {
			const a = i * 0.25;
			b.between(0x664c36, [a, sag(a), 0], [a + 0.25, sag(a + 0.25), 0], 0.009);
		}
		for (let j = -2; j <= 2; j++) {
			const u = 0.817 * j,
				h = 0.91 + 0.36 * b.random(),
				w = 0.59 + 0.143 * b.random();
			const tilt = Math.atan(0.084 * u);
			const c = b.pick(cloth);
			b.at(u, sag(u), 0, 0, () => {
				b.use("dyed", () =>
					b.piece(
						"fabric",
						c,
						[Math.sin(tilt) * h * 0.5, -Math.cos(tilt) * h * 0.5, 0],
						[w, h, 1],
						[0, 0, tilt],
					),
				);
				for (const s of [-1, 1])
					b.box(
						0xbf9864,
						s * w * 0.394,
						s * w * 0.394 * Math.sin(tilt),
						0,
						0.026,
						0.112,
						0.036,
					);
			});
		}
	});
}
