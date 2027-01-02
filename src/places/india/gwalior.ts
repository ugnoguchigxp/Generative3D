import {
	Mesh,
	MeshBasicMaterial,
	MeshLambertMaterial,
	PlaneGeometry,
	SRGBColorSpace,
	TextureLoader,
} from "three";
import { inscription, shrinePosts } from "../../algorithms/india";
import { Build } from "./builder";
const rose = 0xb58c72,
	sand = 0xd3b28d,
	shade = 0x926d5a,
	cream = 0xe3c497;
function pier(b: Build, x: number, z: number) {
	b.box(rose, x, 1.74, z, 0.493, 2.94, 0.493);
	for (const [y, w, h] of [
		[0.39, 0.89, 0.18],
		[0.56, 0.78, 0.16],
		[0.73, 0.65, 0.2],
		[0.91, 0.72, 0.15],
		[1.06, 0.63, 0.15],
		[1.24, 0.55, 0.15],
		[2.17, 0.58, 0.13],
		[2.38, 0.71, 0.2],
		[2.51, 0.78, 0.1],
		[2.62, 0.68, 0.11],
		[2.78, 0.84, 0.19],
		[2.97, 1.05, 0.2],
		[3.12, 1.28, 0.125],
	] as const) {
		b.box(y > 2.3 ? sand : rose, x, y, z, w, h, w);
	}
	for (let i = 0; i < 4; i++)
		b.at(x, 0, z, (i * Math.PI) / 2, () => {
			for (const dx of [-0.173, 0.173])
				b.box(sand, dx, 1.73, 0.252, 0.047, 0.83, 0.052);
			b.box(shade, 0, 1.73, 0.257, 0.256, 0.76, 0.034);
			b.box(rose, 0, 1.74, 0.28, 0.216, 0.62, 0.04);
			b.box(sand, 0, 1.72, 0.303, 0.132, 0.132, 0.052, [0, 0, 0.785]);
			for (let j = -2; j <= 2; j++)
				b.piece("ball", cream, [j * 0.116, 2.373, 0.354], [0.109, 0.14, 0.075]);
			b.between(sand, [0, 2.64, 0.18], [0, 3.05, 0.62], 0.118, 0.192);
		});
}
/** The full CC0 photograph stays intact. Project the stone quadrilateral onto a subdivided plane. */
function mountRecord(b: Build) {
	const v = inscription;
	const plane = new PlaneGeometry(v.width, v.height, 32, 32);
	const uv = plane.getAttribute("uv");
	// Corners in the original photograph, top left clockwise. Interpolate in perspective.
	for (let i = 0; i < uv.count; i++) {
		const s = uv.getX(i),
			t = 1 - uv.getY(i);
		const left = 1 - s,
			right = s * 1.4,
			den = left + right;
		const x = (left * (0.203 - 0.048 * t) + right * (0.882 - 0.026 * t)) / den;
		const y = (left * (0.012 + 0.94 * t) + right * (0.192 + 0.681 * t)) / den;
		uv.setXY(i, x, 1 - y);
	}
	const mat = new MeshLambertMaterial({ color: 0xf3dfc9 });
	const face = new Mesh(plane, mat);
	face.position.set(v.x, v.y, v.z);
	face.rotation.y = Math.PI / 2;
	face.receiveShadow = true;
	b.group.add(face);
	// Keep the 1892 plate separate. No paint or modern lettering on the stone.
	const print = new Mesh(
		new PlaneGeometry(v.width, v.height),
		new MeshBasicMaterial({ color: 0xf9eacf }),
	);
	print.position.copy(face.position);
	print.rotation.copy(face.rotation);
	print.visible = false;
	b.group.add(print);
	return {
		showPrint(visible: boolean) {
			print.visible = visible;
			face.visible = !visible;
		},
		async load() {
			const url = new URL(
				"../../parts/india/assets/gwalior.webp?no-inline",
				import.meta.url,
			).href;
			const plate = new URL(
				"../../parts/india/assets/print.webp?no-inline",
				import.meta.url,
			).href;
			const loader = new TextureLoader();
			const texture = await loader.loadAsync(url);
			texture.colorSpace = SRGBColorSpace;
			texture.anisotropy = 8;
			mat.map = texture;
			mat.emissiveMap = texture;
			mat.emissive.setHex(0x988774);
			mat.needsUpdate = true;
			const page = await loader.loadAsync(plate);
			page.colorSpace = SRGBColorSpace;
			page.anisotropy = 8;
			print.material.map = page;
			print.material.needsUpdate = true;
		},
	};
}
export function gwalior(b: Build) {
	b.box(0x9d8570, -3, -0.28, 1, 32, 0.51, 14);
	b.path([-15.5, 2.74], [8.6, 2.74], {
		width: 6.2,
		paving: "stones",
		tint: 0xffd3af,
		scale: 0.64,
	});
	// Stratified cliff around a recessed porch. The cut and path are open at the front.
	for (let i = 0; i < 19; i++) {
		const y = i * 0.84 + 0.3;
		for (let j = -6; j < 4; j++) {
			const x = j * 3.65 + (i % 2) * 1.5;
			const front =
				Math.abs(x) < 5.35 ? (i < 12 ? -5.07 : -4) : 0.3 - b.random() * 1.8;
			const c = b.pick([0xab8065, 0x9c6f56, 0xc19a74, 0x856452, 0x97705b]);
			b.box(c, x, y, front - 3.55, 4, 0.88, 7);
			b.piece(
				b.pick(["outcrop", "ledge"] as const),
				c,
				[x, y, front - 0.62],
				[5.56, 1.82, 1.49],
				[0.08, b.random() * 0.16, 0.035],
			);
		}
	}
	for (const s of [-1, 1]) {
		b.box(0xad8769, s * 4.85, 2.4, -3.36, 5.56, 5.6, 4.35);
		b.box(0x99715b, s * 3.79, 3.46, -4.14, 2.1, 7.2, 3.66);
		for (let k = 0; k < 10; k++) {
			const y = 0.32 + k * 0.582;
			b.piece(
				b.pick(["outcrop", "ledge"] as const),
				b.pick([0xaf8667, 0x98715a, 0xb08b71]),
				[4.35 * s, y, -1.51],
				[3.91, 0.91, 0.92],
				[0.11, b.random() * 0.11, -0.046],
			);
			b.box(shade, 2.53 * s, y, -1.16, 0.74, 0.026, 0.06);
		}
		b.box(rose, s * 2.09, 1.81, -3.57, 0.42, 3.12, 2.8);
		b.box(sand, s * 1.84, 1.59, -2.12, 0.88, 2.8, 0.32);
		for (let j = 0; j < 4; j++)
			b.box(
				j % 2 === 0 ? rose : sand,
				s * (1.04 + j * 0.115),
				1.6,
				-1.96,
				0.09,
				2.74,
				0.24,
			);
	}
	b.box(rose, 0, 0.075, -1.99, 4.65, 0.15, 4.82);
	b.box(sand, 0, 0.22, -2.5, 4.2, 0.16, 5);
	b.box(shade, 0, 1.78, -5, 4.42, 3.1, 0.36);
	b.box(0x342f2b, 0, 1.529, -4.787, 1.84, 2.46, 0.12);
	for (const s of [-1, 1]) {
		for (let i = 0; i < 4; i++) {
			b.box(
				i % 2 ? sand : rose,
				(0.94 + 0.137 * i) * s,
				1.52,
				-4.703,
				0.126,
				2.45,
				0.18,
			);
			b.box(
				i % 2 ? sand : rose,
				0,
				2.735 + 0.094 * i,
				-4.67,
				2.03 + 0.25 * i,
				0.076,
				0.17,
			);
		}
		for (let j = 0; j < 6; j++) {
			const x = (j + 0.5) * 0.15 * s;
			b.box(0x51463a, x, 1.52, -4.708, 0.023, 2.44, 0.03);
		}
	}
	for (let j = 0; j < 10; j++)
		b.box(0x51463a, 0, 0.38 + j * 0.248, -4.695, 1.85, 0.023, 0.035);
	for (let i = 0; i < 19; i++) {
		const x = (i - 9) * 0.247;
		b.box(shade, x, 3.35, 0.67, 0.174, 0.174, 0.04, [0, 0, Math.PI / 4]);
		b.box(sand, x, 3.35, 0.705, 0.111, 0.111, 0.044, [0, 0, Math.PI / 4]);
	}
	for (const [x, z] of shrinePosts) pier(b, x, z);
	b.box(rose, 0, 3.35, -2.04, 4.78, 0.43, 5.4);
	for (const y of [3.2, 3.46, 3.68]) b.box(sand, 0, y, -2, 5.03, 0.099, 5.59);
	for (let i = -14; i <= 14; i++)
		b.box(rose, i * 0.163, 3.56, 0.761, 0.122, 0.16, 0.147);
	// A clustered, tapering shikhara behind the flat porch canopy.
	for (let i = 0; i < 18; i++) {
		const t = i / 18,
			w = 4.14 * (1 - 0.76 * t ** 1.66);
		const y = 3.84 + 0.285 * i,
			c = i < 6 ? rose : sand;
		b.box(c, 0, y, -2.95, w, 0.292, w);
		for (const s of [-1, 1]) {
			b.box(c, s * w * 0.318, y, -2.95 + w * 0.497, w * 0.225, 0.275, 0.39);
			b.box(c, s * w * 0.501, y, -2.95, 0.45, 0.284, w * 0.36);
		}
		b.box(c, 0, y, -2.95 + w * 0.52, w * 0.31, 0.268, 0.71);
		if (i < 7) {
			b.box(shade, 0, y + 0.117, -2.95, w + 0.13, 0.055, w + 0.13);
			for (let j = -2; j <= 2; j++)
				b.box(
					sand,
					j * 0.19,
					y,
					-2.95 + w * 0.52 + 0.366,
					0.087,
					0.087,
					0.049,
					[0, 0, 0.785],
				);
		}
	}
	for (let j = 0; j < 18; j++)
		b.at(0, 8.99, -2.95, (j * Math.PI) / 9, () =>
			b.piece("ball", sand, [0.53, 0, 0], [0.34, 0.48, 0.31]),
		);
	b.pole(rose, 0, 9.21, -2.95, 0.49, 0.28, true);
	b.piece("ball", sand, [0, 9.49, -2.95], [0.48, 0.58, 0.48]);
	b.use("stone", () => b.box(shade, -3, 0.37, 5.98, 30, 0.74, 0.39));
	b.box(sand, -3, 0.8, 5.98, 30, 0.135, 0.54);
	for (let i = -7; i <= 4; i++) b.box(rose, i * 2, 0.48, 5.98, 0.5, 0.96, 0.51);
	for (let i = -5; i < 4; i++) {
		b.plant("shade", i * 4, 9, -0.3 + b.random() * 5 + 2.3);
		b.piece(
			b.pick(["outcrop", "ledge"] as const),
			0x92916e,
			[i * 13, -6, 26],
			[29, 16 + b.random() * 13, 20],
		);
	}
	// Return of the rampart beyond the accessible ends of the approach.
	for (const s of [-1, 1]) {
		const end = s > 0 ? 9.1 : -15.3;
		b.use("stone", () => b.box(shade, end, 1.36, 2.46, 0.51, 2.9, 7.44));
		for (let j = 0; j < 13; j++)
			b.box(rose, end, 3.02, j * 0.567 - 0.92, 0.58, 0.488, 0.364);
		b.plant("shade", end + s * 1.04, 3, 7.79);
		for (let j = 0; j < 8; j++)
			b.piece(
				b.pick(["outcrop", "ledge"] as const),
				0x8c8c6d,
				[end + s * 11, -6, 5 * j],
				[26, 17 + b.random() * 9, 26],
			);
	}
	return mountRecord(b);
}
