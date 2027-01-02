import { Fossil, ivory, ochre } from "./fossil";
import { type P } from "./kit";

// Norman (1980), figs. 22, 40, 44, 46–51. A waisted centrum below
// the arch, a flattened neural spine above, and paired transverse processes.
function vertebra(
	f: Fossil,
	x: number,
	y: number,
	w: number,
	r: number,
	h: number,
	lean: number,
	n: number,
) {
	f.sweep(
		ivory,
		n,
		[x - w * 0.5, y, 0, r, r * 0.94],
		[x - w * 0.38, y, 0, r * 1.05, r],
		[x, y, 0, r * 0.83, r * 0.76],
		[x + w * 0.39, y, 0, r, r],
		[x + w * 0.49, y, 0, r * 0.93, r * 0.92],
	);
	f.sweep(
		ochre,
		n,
		[x, y + r * 0.53, 0, w * 0.36, r * 0.57],
		[x, y + r, 0, w * 0.46, r * 0.71],
		[x - lean * 0.34, y + r + h * 0.28, 0, w * 0.35, r * 0.42],
		[x - lean * 0.95, y + r + h * 0.93, 0, w * 0.34, r * 0.21],
		[x - lean, y + r + h, 0, w * 0.3, r * 0.17],
	);
}
export function trunk(f: Fossil, side: Fossil) {
	// Eight sacrals, sixteen dorsals, then eleven progressively smaller cervicals.
	for (let i = 0; i < 24; i++) {
		const x = (i - 3.5) * 0.119,
			t = Math.max(0, (i - 5) / 18),
			y = 0.212 * Math.sin(t * Math.PI * 1.32);
		const r = 0.091 - 0.016 * t,
			h = 0.397 - 0.263 * t ** 1.8;
		vertebra(f, x, y, 0.118, r, h, 0.086 - 0.067 * t, 9);
		side.sweep(
			ochre,
			7,
			[x, y + 0.074, 0.029, 0.043],
			[x - 0.034, y + 0.126, 0.083, 0.048],
			[x - 0.06, y + 0.16, 0.176 - 0.055 * t, 0.027],
		);
		if (i < 8) continue;
		// Each rib curves out from two attachment points and flattens near the sternum.
		const q = (i - 8) / 15,
			fullness = Math.sin(q * Math.PI) ** 0.75;
		const depth = 0.427 + 0.991 * fullness + 0.105 * q;
		const z = 0.238 + 0.344 * fullness,
			back = 0.08 + 0.23 * q;
		side.sweep(
			ivory,
			8,
			[x, y + 0.05, 0.046, 0.024],
			[x - 0.044, y + 0.114, 0.137, 0.034],
			[x - 0.073, y + 0.064, z * 0.49, 0.033, 0.027],
			[x - back * 0.51, y - depth * 0.166, z * 0.837, 0.027, 0.021],
			[x - back * 0.8, y - depth * 0.4, z, 0.025, 0.019],
			[x - back, y - depth * 0.65, z * 0.932, 0.024, 0.018],
			[x - back - 0.006, y - depth * 0.855, z * 0.694, 0.024, 0.016],
			[x - back + 0.044, y - depth * 0.965, z * 0.431, 0.021, 0.014],
			[x - back + 0.067, y - depth, z * 0.297, 0.017, 0.011],
		);
	}
	for (let i = 0; i < 11; i++) {
		const t = i / 10,
			x = 2.421 + 0.088 * i,
			y = -0.171 + 0.59 * t * t * (3 - 2 * t),
			r = 0.073 - 0.024 * t;
		vertebra(f, x, y, 0.09, r, 0.097 - 0.036 * t, 0.042, 8);
		side.sweep(
			ivory,
			7,
			[x + 0.023, y + 0.054, 0.022, 0.024],
			[x - 0.018, y + 0.073, 0.062, 0.042, 0.032],
			[x - 0.068, y + 0.048, 0.073, 0.019],
		);
		if (i < 8)
			side.sweep(
				ochre,
				6,
				[x, y, 0.052, 0.018],
				[x - 0.046, y - 0.044, 0.095, 0.014],
				[x - 0.138, y - 0.108, 0.105, 0.006],
			);
	}
	// The shoulder blade lies outside the rib basket. The glenoid joins it to the coracoid.
	side.sweep(
		ivory,
		11,
		[1.287, 0.243, 0.329, 0.067, 0.026],
		[1.334, 0.215, 0.363, 0.091, 0.027],
		[1.618, 0.023, 0.514, 0.076, 0.036],
		[1.89, -0.197, 0.533, 0.071, 0.045],
		[2.062, -0.349, 0.486, 0.115, 0.061],
		[2.149, -0.468, 0.43, 0.112, 0.066],
		[2.187, -0.509, 0.424, 0.075, 0.05],
	);
	side.sweep(
		ochre,
		9,
		[2.102, -0.414, 0.456, 0.062],
		[2.219, -0.403, 0.414, 0.124, 0.066],
		[2.297, -0.498, 0.369, 0.109, 0.053],
		[2.311, -0.615, 0.289, 0.058, 0.034],
	);
	side.sweep(
		ochre,
		8,
		[2.286, -0.58, 0.273, 0.053],
		[2.237, -0.761, 0.216, 0.073, 0.048],
		[2.038, -0.973, 0.212, 0.05, 0.033],
		[1.873, -1.114, 0.17, 0.058, 0.017],
	);
	// Ilium, prepubic blade, ischium with distal boot, thin postpubis (fig. 64).
	side.sweep(
		ivory,
		11,
		[-0.651, -0.279, 0.238, 0.016, 0.024],
		[-0.492, -0.197, 0.249, 0.065, 0.039],
		[-0.239, -0.052, 0.296, 0.136, 0.057],
		[-0.034, 0.024, 0.316, 0.101, 0.066],
		[0.108, 0.078, 0.309, 0.054, 0.048],
		[0.292, 0.065, 0.267, 0.049, 0.045],
		[0.458, 0.028, 0.229, 0.037, 0.03],
		[0.526, 0.02, 0.202, 0.013, 0.02],
	);
	side.sweep(
		ochre,
		9,
		[0.049, 0.047, 0.295, 0.042],
		[0.15, -0.024, 0.302, 0.074],
		[0.205, -0.123, 0.29, 0.065],
		[0.343, -0.169, 0.277, 0.062, 0.034],
		[0.545, -0.146, 0.242, 0.081, 0.028],
		[0.667, -0.151, 0.235, 0.112, 0.024],
		[0.711, -0.163, 0.219, 0.071, 0.021],
	);
	side.sweep(
		ivory,
		11,
		[-0.162, -0.095, 0.291, 0.069],
		[-0.147, -0.214, 0.273, 0.091, 0.064],
		[-0.042, -0.334, 0.268, 0.123, 0.053],
		[-0.198, -0.527, 0.216, 0.068, 0.041],
		[-0.344, -0.838, 0.153, 0.047, 0.031],
		[-0.429, -1.161, 0.08, 0.041, 0.027],
		[-0.438, -1.397, 0.046, 0.058, 0.029],
		[-0.42, -1.457, 0.041, 0.084, 0.038],
		[-0.393, -1.484, 0.035, 0.052, 0.024],
	);
	side.sweep(
		ochre,
		8,
		[0.198, -0.119, 0.287, 0.051],
		[0.135, -0.287, 0.277, 0.039],
		[0.074, -0.418, 0.222, 0.022],
		[-0.176, -0.744, 0.178, 0.017],
		[-0.29, -0.965, 0.109, 0.009],
	);
}

export const joint = 3.127;
export function tail(f: Fossil, tip: boolean) {
	const from = tip ? joint : 0.476,
		end = tip ? 5.4 : joint,
		count = tip ? 26 : 22;
	for (let i = 0; i < count; i++) {
		const step = (end - from) / count,
			dist = from + (i + 0.5) * step;
		const x = (tip ? joint : 0) - dist;
		const t = 1 - (dist - 0.476) / 4.924;
		const r = 0.013 + 0.087 * t,
			h = 0.016 + 0.372 * t ** 1.62;
		vertebra(
			f,
			x,
			0,
			step * 0.993,
			r,
			h,
			0.013 + 0.153 * t,
			tip ? (i < 12 ? 6 : 5) : 8,
		);
		if (!tip || i < 9) {
			const depth = r + 0.297 * t * t;
			f.sweep(
				ochre,
				7,
				[x - 0.043, -r * 0.64, 0, r * 0.33, r * 0.56],
				[x - 0.061, -r - (depth - r) * 0.24, 0, r * 0.3, r * 0.29],
				[
					x - 0.089 * t - 0.062,
					-r - (depth - r) * 0.72,
					0,
					0.021 * t + 0.004,
					r * 0.21,
				],
				[x - 0.064 - 0.151 * t, -depth, 0, 0.015 * t + 0.002, r * 0.19],
			);
		}
		if (!tip && i < 14)
			for (const s of [-1, 1]) {
				const z = s * (0.23 - i * 0.01);
				f.sweep(
					ochre,
					6,
					[x, r, 0.034 * s, 0.025],
					[x - 0.028, r + 0.027, z * 0.65, 0.031],
					[x - 0.084, r + 0.016, z, 0.016],
				);
			}
	}
}
// Crossed layers above the centra. The demonstration picks them out in gold.
export function lattice() {
	const f = new Fossil();
	for (let j = 0; j < 15; j++)
		for (const sign of [-1, 1]) {
			const start = 0.23 - 0.184 * j;
			const at = (u: number): P => {
				const x = start - u * 0.674,
					k = 1 + x * 0.19;
				return [
					x,
					(0.264 + sign * (u - 0.5) * 0.239) * k,
					(0.127 + sign * 0.014) * k,
				];
			};
			f.sweep(
				0xffb139,
				6,
				[...at(0), 0.008],
				[...at(0.17), 0.013],
				[...at(0.84), 0.012],
				[...at(1), 0.005],
			);
		}
	return f;
}
