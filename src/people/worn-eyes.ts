/**
 * Fits an eyewear prop (glasses or sunglasses from src/things/eyewear.ts) onto a person's face.
 * Scales uniformly to clear the temples and eyes, seats the front plane ahead of eyelashes/brows,
 * and binds rigidly to the `head` bone.
 */
import { Matrix4, Vector3 } from "three";
import type { Dressed } from "./dress";
import { smooth } from "./extras-mesh";
import type { Model } from "./model";
import type { Rig } from "./rig";
import type { Laid } from "./worn-neck";

type V3 = [number, number, number];
/** Metres: the squares in which the face is measured, and how far the rims stay off it, for a brow that goes up. */
const CELL = 0.0025;
const CLEAR = 0.002;
/** Metres from the tip of the bar between the lenses back to the ends of the front. */
const FRONT = 0.026;

export function spectacles(model: Model, rig: Rig) {
	const bone = rig.names.indexOf("head");
	const { marks, at: rest, zones } = model;
	/** The triangles of the skin of the face. */
	const before: number[] = [];
	const sideCorners: number[] = [];
	for (let v = 0; v < model.head; v++) {
		if (zones[v * 3 + 1]! < 100) sideCorners.push(v);
	}
	const { skin } = model.parts;
	for (let i = 0; i < skin.length; i += 3) {
		const of = [skin[i]!, skin[i + 1]!, skin[i + 2]!];
		if (of.every((v) => v < model.head && rest[v * 3 + 2]! > 0.055))
			before.push(...of);
	}

	return (
		{ made }: Dressed,
		flat: Float32Array,
		all: readonly Float32Array[] = [flat],
	): Laid => {
		const mark = (name: string) =>
			new Vector3().fromArray(made.at, marks[name]! * 3);
		const irisL = mark("iris_l");
		const irisR = mark("iris_r");
		const earL = mark("earroot_l");
		const earR = mark("earroot_r");
		const midX = (irisL.x + irisR.x) / 2;
		const eyeY = (irisL.y + irisR.y) / 2 - 0.002;
		const eyeSpread = Math.max(0.031, Math.abs(irisL.x - irisR.x) / 2);
		const earHalfW = Math.max(Math.abs(earL.x), Math.abs(earR.x));
		const earTopY = (earL.y + earR.y) / 2 + 0.02;

		// Measure incoming eyewear orientation & bounds across all parts.
		// (`heldOf()` rotates props by π around Y, so the dense front lens plane may sit at -z.)
		let minZ = Infinity;
		let maxZ = -Infinity;
		let maxAbsX = 0;
		for (const part of all)
			for (let i = 0; i < part.length; i += 3) {
				maxAbsX = Math.max(maxAbsX, Math.abs(part[i]!));
				minZ = Math.min(minZ, part[i + 2]!);
				maxZ = Math.max(maxZ, part[i + 2]!);
			}
		let nearMin = 0;
		let nearMax = 0;
		for (const part of all)
			for (let i = 0; i < part.length; i += 3) {
				if (part[i + 2]! < minZ + 0.02) nearMin++;
				if (part[i + 2]! > maxZ - 0.02) nearMax++;
			}
		const flip = nearMin > nearMax;
		if (flip) {
			const oldMin = minZ;
			minZ = -maxZ;
			maxZ = -oldMin;
		}
		// Measure vertical midpoint of the front lens plane.
		let frontMinY = Infinity;
		let frontMaxY = -Infinity;
		for (const part of all)
			for (let i = 0; i < part.length; i += 3) {
				const pz = flip ? -part[i + 2]! : part[i + 2]!;
				if (pz > maxZ - 0.015) {
					frontMinY = Math.min(frontMinY, part[i + 1]!);
					frontMaxY = Math.max(frontMaxY, part[i + 1]!);
				}
			}
		const lensY = frontMinY < frontMaxY ? (frontMinY + frontMaxY) / 2 : 0.025;

		const targetHalfW = Math.max(earHalfW + 0.005, eyeSpread + 0.036);
		const scale = Math.min(
			1.22,
			Math.max(0.84, targetHalfW / (maxAbsX || 0.07)),
		);

		// How far the face comes forward at each place of a grid over it.
		const face = new Map<string, number>();
		const corner = (v: number) =>
			[0, 1, 2].map((k) => made.at[v * 3 + k]!) as V3;
		for (let i = 0; i < before.length; i += 3) {
			const [a, b, c] = [0, 1, 2].map((k) => corner(before[i + k]!)) as [
				V3,
				V3,
				V3,
			];
			const area =
				(b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
			if (Math.abs(area) < 1e-9) continue;
			const [left, right, low, high] = [
				Math.ceil(Math.min(a[0], b[0], c[0]) / CELL),
				Math.floor(Math.max(a[0], b[0], c[0]) / CELL),
				Math.ceil(Math.min(a[1], b[1], c[1]) / CELL),
				Math.floor(Math.max(a[1], b[1], c[1]) / CELL),
			];
			for (let x = left; x <= right; x++)
				for (let y = low; y <= high; y++) {
					const [dx, dy] = [x * CELL - a[0], y * CELL - a[1]];
					// Allow lower inner bridge flanks slightly behind the rim front.
					if (
						Math.abs(x * CELL - midX) < eyeSpread * 0.45 &&
						y * CELL < eyeY - 0.004
					)
						continue;
					const u = (dx * (c[1] - a[1]) - (c[0] - a[0]) * dy) / area;
					const w = ((b[0] - a[0]) * dy - dx * (b[1] - a[1])) / area;
					if (u < 0 || w < 0 || u + w > 1) continue;
					const z = a[2] + u * (b[2] - a[2]) + w * (c[2] - a[2]);
					const key = `${x} ${y}`;
					face.set(key, Math.max(face.get(key) ?? -Infinity, z));
				}
		}
		const faceAt = (x: number, y: number) => {
			const [i, j] = [Math.floor(x / CELL), Math.floor(y / CELL)];
			let z = -Infinity;
			for (const a of [i, i + 1])
				for (const b of [j, j + 1])
					z = Math.max(z, face.get(`${a} ${b}`) ?? -Infinity);
			return z;
		};
		// As near the eyes as they go with no part of the rims in the brow or the cheeks.
		// (Not from the ridge of the nose, that stands out below the bar between the lenses: it would keep them a finger off the eyes.)
		let zFront = Math.max(irisL.z, irisR.z) + 0.014;
		for (const part of all)
			for (let i = 0; i < part.length; i += 3) {
				const behind = maxZ - (flip ? -part[i + 2]! : part[i + 2]!);
				// (The front goes back at its ends, as a face does; from there on it is the arms.)
				if (behind > FRONT || Math.abs(part[i]!) > 0.86 * maxAbsX) continue;
				const x = midX + (flip ? -part[i]! : part[i]!) * scale;
				const y = eyeY + (part[i + 1]! - lensY) * scale;
				zFront = Math.max(zFront, faceAt(x, y) + CLEAR + behind * scale);
			}

		const widthAt = (y: number, z: number, g: number) => {
			let out = 0;
			for (const v of sideCorners)
				if (
					Math.abs(made.at[v * 3 + 1]! - y) < 0.01 &&
					Math.abs(made.at[v * 3 + 2]! - z) < 0.01
				)
					out = Math.max(out, made.at[v * 3]! * g);
			return out;
		};

		const many = flat.length / 3;
		const laid = new Float32Array(flat.length);
		const of = new Uint8Array(many * 4);
		const hold = new Uint8Array(many * 4);
		const depthSpan = Math.max(0.06, maxZ - minZ);
		for (let v = 0; v < many; v++) {
			const x = flip ? -flat[v * 3]! : flat[v * 3]!;
			const y = flat[v * 3 + 1]!;
			const z = flip ? -flat[v * 3 + 2]! : flat[v * 3 + 2]!;
			const tz = smooth(maxZ - 0.012, maxZ - depthSpan * 0.72, z);
			const g = x >= 0 ? 1 : -1;
			const wy = eyeY + (y - lensY) * scale + tz * (earTopY - eyeY) * 0.15;
			const wz = zFront + (z - maxZ) * scale;
			let wx = midX + x * scale;
			if (tz > 0.05 && Math.abs(x) > maxAbsX * 0.65) {
				const need = widthAt(wy, wz, g) + 0.0035;
				if (wx * g < need) wx = g * need;
			}
			laid[v * 3] = wx;
			laid[v * 3 + 1] = wy;
			laid[v * 3 + 2] = wz;
			of[v * 4] = bone;
			hold[v * 4] = 255;
		}
		const place = new Matrix4().makeTranslation(
			midX,
			eyeY - lensY * scale,
			zFront - maxZ * scale,
		);
		return { at: laid, of, hold, comes: { bone: "head", at: place } };
	};
}
