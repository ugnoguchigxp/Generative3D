import {
	BufferGeometry,
	Float32BufferAttribute,
	Vector3,
	CatmullRomCurve3,
} from "three";

export type P = [number, number, number];
export type Ring = [number, number, number, number, number?];
const { sin, cos, PI } = Math;
const tau = 2 * PI;
export function clay() {
	const pos: number[] = [],
		indices: number[] = [];
	// Each closed contour goes from front towards +x. Adjacent contours share normals.
	function surface(
		count: number,
		steps: number,
		at: (u: number, t: number) => P,
	) {
		const start = pos.length / 3;
		for (let i = 0; i <= steps; i++)
			for (let j = 0; j < count; j++) {
				pos.push(...at((j * tau) / count, i / steps));
				if (i) {
					const a = start + (i - 1) * count + j,
						b = start + (i - 1) * count + ((j + 1) % count);
					indices.push(a, b, a + count, b, b + count, a + count);
				}
			}
	}
	function oval(
		x: number,
		y: number,
		z: number,
		w: number,
		h = w,
		d = w,
		turn = 0,
		detail = 12,
	) {
		surface(detail, Math.max(6, detail / 2), (a, t) => {
			const b = (t - 0.5) * PI * 0.9999,
				u = w * sin(a) * cos(b),
				v = h * sin(b);
			return [
				x + cos(turn) * u - sin(turn) * v,
				y + sin(turn) * u + cos(turn) * v,
				z + d * cos(a) * cos(b),
			];
		});
	}
	function tube(rows: Ring[], count = 10) {
		const line = new CatmullRomCurve3(
			rows.map(([x, y, z]) => new Vector3(x, y, z)),
		);
		const r = new CatmullRomCurve3(
			rows.map(([, , , x, y]) => new Vector3(x, y ?? x, 0)),
			false,
			"catmullrom",
		);
		let across = new Vector3(1, 0, 0),
			side = new Vector3(),
			centre = new Vector3(),
			wide = new Vector3();
		surface(count, 2 * (rows.length - 1), (a, t) => {
			if (!a) {
				const tangent = line.getTangent(t);
				if (Math.abs(tangent.dot(across)) > 0.998) across.set(0, 0, 1);
				side.crossVectors(across, tangent).normalize();
				across = new Vector3().crossVectors(tangent, side);
				centre = line.getPoint(t);
				wide = r.getPoint(t);
			}
			return centre
				.clone()
				.addScaledVector(across, sin(a) * Math.max(0.00005, wide.x))
				.addScaledVector(side, cos(a) * Math.max(0.00005, wide.y))
				.toArray();
		});
	}
	function shape() {
		const geometry = new BufferGeometry();
		geometry.setAttribute("position", new Float32BufferAttribute(pos, 3));
		geometry.setIndex(indices);
		geometry.computeVertexNormals();
		return geometry;
	}
	function mesh(position: ArrayLike<number>, index: ArrayLike<number>) {
		const start = pos.length / 3;
		const map = new Map<number, number>();
		for (let i = 0; i < index.length; i++) {
			const id = index[i]!;
			if (!map.has(id)) {
				map.set(id, start + map.size);
				pos.push(
					position[3 * id]!,
					position[3 * id + 1]!,
					position[3 * id + 2]!,
				);
			}
			indices.push(map.get(id)!);
		}
	}
	// Apply a local coordinate frame only to the part just carved.
	function local(
		place: (x: number, y: number, z: number) => P,
		make: () => void,
	) {
		const start = pos.length;
		make();
		for (let i = start; i < pos.length; i += 3) {
			const p = place(pos[i]!, pos[i + 1]!, pos[i + 2]!);
			pos[i] = p[0];
			pos[i + 1] = p[1];
			pos[i + 2] = p[2];
		}
	}
	return { oval, tube, surface, shape, mesh, local };
}
export type Clay = ReturnType<typeof clay>;
