/** 荷を積んだ、平底の川舟。帆柱は、橋の下では倒す。へさきは +x、水の面が y=0。 */
import * as T from "three";
import {
	bar,
	box,
	joined,
	mesh,
	rolls,
	skinned,
	tinted,
	wooden,
	woven,
} from "../strata/kit";

const [LONG, WIDE] = [11, 3];
export function cargo(colour: string) {
	const root = new T.Group();
	const half = (u: number) =>
		(WIDE / 2) *
		(0.62 +
			0.38 * Math.sin(Math.PI * Math.min(1, Math.max(0, 0.12 + u * 0.8)))) *
		(1 - 0.35 * Math.max(0, u - 0.86) * 7);
	const rim = (u: number) =>
		0.75 + 0.62 * Math.max(0, (Math.abs(u - 0.48) - 0.22) / 0.3) ** 2;
	const hull = woven(60, 18, (u, v) => {
		const a = (v - 0.5) * 2;
		const x = (u - 0.5) * LONG;
		const k = Math.sign(a) * Math.min(1, Math.abs(a) * 1.7);
		const up = Math.max(0, Math.abs(a) * 1.7 - 1) / 0.7;
		const lift = 0.9 * Math.max(0, Math.abs(u - 0.48) - 0.3) ** 1.2 * 3;
		return [
			x,
			-0.55 + lift * 0.5 + up * (rim(u) + 0.55 - lift * 0.5),
			k * half(u) * (0.86 + 0.14 * up),
		];
	});
	const planks = wooden(colour);
	planks.side = T.DoubleSide;
	const deck = woven(40, 4, (u, v) => [
		(u - 0.5) * LONG * 0.94,
		0.34 + 0.5 * Math.max(0, Math.abs(u - 0.48) - 0.3),
		(v - 0.5) * 2 * half(0.03 + u * 0.94) * 0.95,
	]);
	// へさきと、ともの板。
	const ends = [0, 1].map((u) =>
		woven(12, 6, (p, q) => {
			const low = -0.55 + 1.35 * (Math.abs(u - 0.48) - 0.3) ** 1.2;
			return [
				(u - 0.5) * LONG,
				low + (rim(u) - low) * q,
				(p - 0.5) * 2 * half(u) * (0.86 + 0.14 * q),
			];
		}),
	);
	root.add(
		mesh(hull, planks),
		mesh(deck, planks),
		...ends.map((it) => mesh(it, planks)),
	);
	// むしろの屋根。
	const mat = skinned({
		color: "#a98f61",
		own: true,
		bump: 0.012,
		side: T.DoubleSide,
		paint: `float a=sin(p.x*26.)*sin((p.y+p.z)*26.);c*=.8+.16*a+.2*n3(p*3.);b=a;`,
	});
	const roof = woven(12, 20, (u, v) => {
		const a = Math.PI * v;
		return [-3.4 + 3 * u, 0.6 + 1.25 * Math.sin(a) ** 0.8, 1.22 * Math.cos(a)];
	});
	root.add(mesh(roof, mat));
	// 米の俵と、箱。
	const rnd = rolls(22);
	const sacks: T.BufferGeometry[] = [];
	for (let i = 0; i < 26; i++) {
		const row = Math.floor(i / 13);
		sacks.push(
			tinted(
				new T.CapsuleGeometry(0.2, 0.42, 5, 12)
					.rotateX(Math.PI / 2)
					.rotateY((rnd() - 0.5) * 0.3)
					.translate(
						0.1 + ((i % 13) % 7) * 0.47 + (row ? 0.2 : 0),
						0.58 + row * 0.34,
						i % 13 < 7 ? -0.44 : 0.44,
					),
				["#b8a273", "#a78f61", "#c0ad82"][i % 3]!,
			),
		);
	}
	root.add(
		mesh(
			joined(sacks),
			skinned({
				vertexColors: true,
				own: true,
				bump: 0.01,
				paint: `float g=n3(p*vec3(9.,9.,30.));c*=.74+.4*g;b=g;`,
			}),
		),
	);
	const mast = new T.Group();
	const wood = wooden("#6c5038", "y");
	mast.add(
		mesh(
			joined([
				bar([0, 0, 0], [0, 7.2, 0], 0.085, 0.05),
				bar([0, 6.8, -1.6], [0, 6.8, 1.6], 0.04),
				bar([0, 1.5, -1.75], [0, 1.5, 1.75], 0.045),
			]),
			wood,
		),
	);
	const sail = mesh(
		woven(14, 18, (u, v) => [
			0.42 * Math.sin(Math.PI * v) * Math.sin(Math.PI * (0.15 + 0.7 * u)),
			1.55 + 5.2 * v,
			(u - 0.5) * (3.3 - 0.35 * v),
		]),
		skinned({
			color: "#b5a27a",
			own: true,
			bump: 0.02,
			side: T.DoubleSide,
			paint: `float s=smoothstep(.06,.0,abs(fract(p.y*1.15)-.5));c*=.84+.2*f3(p*2.);c*=1.-.35*s;b=-s;`,
		}),
	);
	mast.add(sail);
	mast.position.set(3.2, 0.3, 0);
	root.add(
		mast,
		mesh(
			joined([
				box(0.5, 0.5, 0.6).translate(-4.4, 0.66, 0),
				bar([-4.9, 1.2, 0], [-7.4, -0.5, 0.2], 0.05),
			]),
			wood,
		),
	);
	return { root, mast };
}
