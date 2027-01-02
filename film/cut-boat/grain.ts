import {
	DataTexture,
	LinearFilter,
	LinearMipmapLinearFilter,
	SRGBColorSpace,
} from "three";
import { boats, ribAt } from "../../src/algorithms/boat";

// Project a continuous side elevation onto the cut hull. Distances on the drawing are in metres, before scaling.
export function grain(original: boolean, cuts: readonly number[]) {
	const w = 1440,
		h = 400;
	const data = new Uint8Array(w * h * 4);
	const base = original ? 0xb86e42 : 0xf3d7a1;
	const peg = 0xe4ac60,
		ink = 0x382222;
	for (let i = 0; i < w; i++) {
		const t = (i + 0.5) / w;
		const { top } = ribAt(boats.rowing, t);
		const z = boats.rowing.long * (t - 0.5);
		const seam = Math.min(...cuts.map((v) => Math.abs(z - v)));
		const x = z - 1.436;
		const sweep = Math.sin(z * 5) * 0.004 + Math.sin(z * 16) * 0.0018;
		for (let j = 0; j < h; j++) {
			const y = (j + 0.5) / h,
				depth = top - y;
			const dy = y - 0.437 - 0.21 * x;
			const radius = Math.hypot(x / 0.154, dy / 0.103);
			const bend = original ? dy * 0.6 * Math.exp(-radius * radius * 0.56) : 0;
			const v = depth + sweep + bend;
			const vein = 330 * v + 1.5 * Math.sin(65 * v + 4 * z);
			const fleck =
				Math.sin(vein * 3.81 + z * 8) * 0.021 +
				Math.cos(143 * i + 41 * j) * 0.018;
			let tone = base;
			let shade =
				1 + 0.052 * Math.sin(vein) + 0.035 * Math.cos(vein * 0.39) + fleck;
			shade *= 1 - 0.28 * Math.min(1, Math.max(0, (depth - 0.22) * 3.1));
			// Gilded edges and a single dark painted strake follow the sheer of each piece.
			if (depth < 0.092) tone = depth < 0.072 ? 0x244044 : peg;
			if (depth > 0.39 && depth < 0.408) tone = 0x653b2a;
			if (seam < 0.006) tone = ink;
			else if (seam < 0.012) tone = peg;
			if (Math.hypot(seam - 0.043, depth - 0.049) < 0.012) tone = peg;
			if (original && radius < 1.35) {
				const r = radius + 0.023 * Math.sin(31 * x + 15 * dy);
				if (r < 1.27) tone = 0x774026;
				if (r < 1.15) tone = peg;
				if (r < 1.05) tone = ink;
				if (r < 0.89) tone = 0xf7dd9c;
				if (Math.hypot(x - 0.008, dy) < 0.064) tone = ink;
				if (Math.hypot(x + 0.01, dy - 0.024) < 0.014) tone = 0xffe0b8;
			}
			if (original && y < 0.36 && Math.abs(x) < 0.18) {
				const crack = -0.082 + 0.18 * (0.36 - y) + 0.014 * Math.sin(y * 82);
				if (Math.abs(x - crack) < 0.006) tone = ink;
			}
			if (!original && Math.abs(x) < 0.174) {
				const line = Math.abs(Math.abs(dy - 0.032 * Math.sin(x * 26)) - 0.05);
				if (line < 0.025) tone = 0xf9e4b6;
				if (line < 0.018) tone = 0x194e69;
			}
			const start = (j * w + i) * 4;
			for (let k = 0; k < 3; k++)
				data[start + k] = Math.min(255, ((tone >> (16 - 8 * k)) & 255) * shade);
			data[start + 3] = 255;
		}
	}
	const map = new DataTexture(data, w, h);
	map.colorSpace = SRGBColorSpace;
	map.minFilter = LinearMipmapLinearFilter;
	map.magFilter = LinearFilter;
	map.generateMipmaps = true;
	map.anisotropy = 4;
	map.needsUpdate = true;
	return map;
}
