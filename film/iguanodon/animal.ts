import * as T from "three";
import {
	ball,
	rod,
	group,
	bake,
	tau,
	mesh,
	rand,
	ease,
	align,
	type P,
	arc,
} from "./kit";
import { phaseAt, speed } from "./stride";
import { hand } from "./skeleton";

type Section = [x: number, y: number, radius: number, halfWidth: number];
// Cross-sections perpendicular to the direction of travel. Dark bands taper off on the flanks.
function hide(g: T.Group, profile: Section[], hue: number) {
	const verts: number[] = [],
		indices: number[] = [],
		colors: number[] = [];
	const n = 32;
	const path = new T.CatmullRomCurve3(
		profile.map(([x, y, r]) => new T.Vector3(x, y, r)),
	);
	const width = new T.CatmullRomCurve3(
		profile.map(([x, y, , r]) => new T.Vector3(x, y, r)),
	);
	for (let i = 0; i <= 152; i++) {
		const { x, y, z: r } = path.getPoint(i / 152),
			d = width.getPoint(i / 152).z;
		for (let j = 0; j < n; j++) {
			const angle = (tau * j) / n,
				v = Math.cos(angle);
			const ripple = 0.998 + 0.007 * rand(i * 913 + j);
			verts.push(x, y + v * r * ripple, Math.sin(angle) * d * ripple);
			const stripe = Math.cos(x * 7 + v * 2.6 + Math.sin(x * 2));
			const tone = new T.Color(hue)
				.lerp(new T.Color(0xe3cc98), ease(-v, 0.23, 0.79) * 0.88)
				.lerp(
					new T.Color(0x334942),
					ease(stripe, 0.15, 0.5) * ease(v, -0.37, 0.43) * 0.85,
				)
				.multiplyScalar(0.89 + 0.21 * rand(i + j * 176));
			colors.push(tone.r, tone.g, tone.b);
			if (!i) continue;
			const a = i * n + j,
				b = i * n + ((j + 1) % n);
			indices.push(a - n, b - n, a, a, b - n, b);
		}
	}
	const geo = new T.BufferGeometry();
	geo.setIndex(indices);
	geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
	geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
	geo.computeVertexNormals();
	const body = mesh(g, geo, 0xffffff);
	body.material = new T.MeshStandardMaterial({
		vertexColors: true,
		side: T.DoubleSide,
	});
	return body;
}

// Flex the tail from its base and expand the chest slightly between the shoulders.
function breathing(skin: T.Mesh) {
	const geo = skin.geometry,
		p = geo.getAttribute("position");
	const tail = [],
		chest = [];
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i),
			y = p.getY(i),
			z = p.getZ(i);
		const weight = ease(-x, 0.76, 5.4);
		const rib = ease(x, 0, 0.98) * (1 - ease(x, 1.12, 2.6));
		tail.push(0, weight * 0.049, weight * 0.412);
		chest.push(0, rib * y * 0.018, rib * z * 0.041);
	}
	geo.morphTargetsRelative = true;
	geo.morphAttributes.position = [
		new T.Float32BufferAttribute(tail, 3),
		new T.Float32BufferAttribute(chest, 3),
	];
	skin.updateMorphTargets();
	return (time: number) => {
		const weights = skin.morphTargetInfluences!;
		weights[0] = Math.sin(Math.PI * time);
		weights[1] = Math.sin(1.49 * time);
	};
}

// Vary the section along each moving limb. Its ends sit inside the rounded joints.
function limb(parent: T.Group, colour: number, radii: number[]) {
	const curve = new T.SplineCurve(
		radii.map((r, i) => new T.Vector2(r, i / (radii.length - 1) - 0.5)),
	);
	const geo = new T.LatheGeometry(curve.getPoints(16), 20);
	const segment = mesh(parent, geo, colour);
	segment.scale.z = 0.91;
	return segment;
}

export function dinosaur(
	parent: T.Group,
	kind: "living" | "nose" | "meat" | "armour",
) {
	const old = kind === "nose",
		meat = kind === "meat",
		plates = kind === "armour";
	const g = group(parent),
		body = group(g);
	const c = meat ? 0xb6704a : plates ? 0x847953 : old ? 0x868571 : 0x7f905d;
	const high = old ? 1.73 : plates ? 1.43 : 2.12;
	body.position.y = high;
	const flank = old || plates ? 0.8 : 0.64;
	const skin = hide(
		body,
		[
			[-5.35, old ? -1.55 : -0.54, 0.012, 0.016],
			[-4.31, old ? -1.32 : -0.41, 0.125, 0.127],
			[-3, -0.38, 0.279, 0.25],
			[-1.76, -0.18, 0.423, 0.374],
			[-0.43, -0.07, 0.76, flank * 0.89],
			[0.36, -0.05, 0.995, flank],
			[1.27, -0.12, meat ? 0.79 : 0.985, flank],
			[2.02, -0.2, 0.77, flank * 0.84],
			[2.65, -0.165, 0.46, flank * 0.55],
			[3.14, old ? -0.11 : 0.255, 0.305, 0.275],
			[3.55, old ? -0.14 : 0.55, 0.24, 0.246],
			[3.76, old ? -0.1 : 0.52, 0.04, 0.03],
		],
		c,
	);
	const breathe = kind === "living" ? breathing(skin) : undefined;
	const h = group(body, 3.52, old ? -0.085 : 0.57);
	const head = group(h);
	const eyes = group(h, 0, 0.083, 0);
	if (old) eyes.scale.set(1.03, 1, 1.24);
	if (meat) eyes.scale.set(1.34, 1, 1.18);
	ball(head, c, 0, 0, 0, 0.459, 0.34, 0.328);
	ball(head, c, 0.356, -0.044, 0, 0.515, 0.222, 0.266);
	ball(head, 0x41342e, 0.39, -0.197, 0, 0.516, 0.076, 0.268);
	ball(head, 0xc4ad75, 0.327, -0.265, 0, 0.487, 0.1, 0.252);
	ball(head, meat ? c : 0x554636, 0.789, -0.133, 0, 0.187, 0.121, 0.235);
	if (meat) head.scale.set(1.34, 1.45, 1.18);
	if (old) head.scale.set(1.03, 1.24, 1.24);
	for (const s of [-1, 1]) {
		ball(head, 0x48402a, 0.71, 0.012, 0.176 * s, 0.053, 0.032, 0.04);
		ball(eyes, 0x384535, 0.116, -0.003, 0.297 * s, 0.108, 0.095, 0.036);
		ball(eyes, 0xe4a950, 0.12, 0, 0.324 * s, 0.058, 0.058, 0.022);
		ball(eyes, 0x222226, 0.13, 0, 0.343 * s, 0.03, 0.046, 0.012);
		ball(eyes, 0xffeecb, 0.148, 0.022, 0.354 * s, 0.012);
		arc(
			head,
			c,
			0.035,
			[-0.02, 0.144, 0.29 * s],
			[0.11, 0.19, 0.29 * s],
			[0.27, 0.131, 0.264 * s],
		);
		if (kind === "living") {
			// Scute markings follow the cheek down to the jaw.
			for (let i = 0; i < 8; i++) {
				const x = -0.21 + i * 0.058,
					y = -0.053 + 0.03 * Math.sin(2 * i);
				const z = 0.328 * Math.sqrt(1 - (x / 0.459) ** 2 - (y / 0.34) ** 2);
				ball(
					head,
					i % 2 ? 0xada15d : 0x516744,
					x,
					y,
					z * s,
					0.023,
					0.018,
					0.011,
				);
			}
			arc(
				head,
				0x586740,
				0.018,
				[-0.263, 0.061, s * 0.26],
				[-0.103, 0.112, s * 0.3],
				[0.072, 0.132, s * 0.295],
			);
			ball(head, 0x66533b, 0.881, -0.173, s * 0.133, 0.056, 0.058, 0.065);
		}
		if (meat)
			for (let j = 0; j < 11; j++)
				rod(
					head,
					0xeddaba,
					[0.18 + j * 0.06, -0.159, 0.244 * s],
					[0.21 + j * 0.06, -0.27, 0.25 * s],
					0.025,
					0,
				);
		if (plates)
			for (let j = 0; j < 10; j++)
				rod(
					body,
					0xb99865,
					[-1.42 + 0.391 * j, 0.21, 0.42 * s],
					[-1.76 + 0.391 * j, 0.83, 1.02 * s],
					0.184,
					0.008,
				);
	}
	if (old) {
		body.scale.y = 1.12;
		h.position.y = 0.053;
		for (let i = -9; i < 15; i++)
			ball(
				body,
				0x575d46,
				i * 0.147,
				0.953 - 0.06 * Math.abs(i - 4),
				0,
				0.102,
				0.093,
				0.115,
				true,
			);
	}
	if (plates)
		for (let j = 0; j < 12; j++)
			ball(
				body,
				0x514738,
				-1.2 + 0.32 * j,
				0.76 - 0.16 * Math.abs(j - 5),
				0,
				0.28,
				0.23,
				0.39,
				true,
			);
	bake(head);
	bake(eyes);
	const horn = group(h, 0.637, 0.083);
	rod(horn, 0xe9b35a, [0, 0, 0], [0.127, 0.581, 0], 0.135, 0.009, 16);
	horn.visible = old;
	const feet: T.Group[] = [];
	const legs = [-1, 1].flatMap((s) =>
		[false, true].map((front) => {
			const leg = group(g),
				x = front ? 2.06 : 0,
				z = (flank - 0.08) * s;
			const thigh =
				kind === "living"
					? limb(
							leg,
							c,
							front
								? [0.216, 0.247, 0.223, 0.169, 0.145]
								: [0.409, 0.46, 0.413, 0.309, 0.239],
						)
					: rod(
							leg,
							c,
							[0, 0, 0],
							[0, 1, 0],
							old ? 0.339 : front ? 0.211 : 0.405,
							old ? 0.232 : front ? 0.149 : 0.25,
							20,
						);
			const shin =
				kind === "living"
					? limb(
							leg,
							c,
							front
								? [0.146, 0.151, 0.125, 0.101, 0.113]
								: [0.233, 0.249, 0.218, 0.154, 0.141],
						)
					: rod(
							leg,
							c,
							[0, 0, 0],
							[0, 1, 0],
							old ? 0.234 : front ? 0.145 : 0.215,
							old ? 0.204 : front ? 0.111 : 0.134,
							18,
						);
			const top = ball(
				leg,
				c,
				0,
				0,
				0,
				front ? 0.24 : 0.402,
				front ? 0.31 : 0.532,
				front ? 0.23 : 0.375,
			);
			const joint = ball(leg, c, 0, 0, 0, front ? 0.157 : 0.259);
			const foot = group(leg);
			if (front && !old && !plates) {
				const palm = hand(foot, s, true).g;
				palm.rotation.y = -Math.PI / 2;
			} else {
				ball(foot, c, 0, -0.16, 0, 0.186, 0.224, 0.174);
				for (let j = -1; j < 2; j++) {
					ball(foot, c, 0.127, -0.297, j * 0.148, 0.243, 0.077, 0.114);
					ball(foot, 0x524333, 0.283, -0.309, j * 0.16, 0.136, 0.06, 0.077);
				}
			}
			bake(foot);
			feet.push(foot);
			return (time: number, bob: number, moving: boolean) => {
				const phase = phaseAt(time, front, s > 0);
				const swing = ease(phase, 0.6, 1);
				// In world space the planted foot is stationary, including both ends of its swing.
				const dx = moving ? 2 * speed * (0.3 + swing - phase) : 0;
				const dy =
					moving && phase > 0.6
						? 0.248 *
							Math.sin((tau * (phase - 0.6)) / 0.8) ** 2 *
							ease(time, 0, 0.167)
						: 0;
				const upper: P = [x, high + (front ? -0.31 : 0) + bob, z];
				const lower: P = [x + dx, 0.372 + dy, z];
				if (front && meat) {
					lower[0] += 0.28;
					lower[1] += 0.876;
				}
				const span = Math.hypot(upper[1] - lower[1], upper[0] - lower[0]),
					len = front ? 0.809 : 1.037;
				const bend =
					Math.sqrt(Math.max(0.016, len ** 2 - (span / 2) ** 2)) *
					(front ? -1 : 1) *
					(old || plates || meat ? 0.48 : 1);
				const middle: P = [
					(upper[0] + lower[0]) / 2 + ((upper[1] - lower[1]) / span) * bend,
					(upper[1] + lower[1]) / 2 + (dx / span) * bend,
					z,
				];
				align(thigh, upper, middle);
				align(shin, middle, lower);
				top.position.set(...upper);
				joint.position.set(...middle);
				foot.position.set(...lower);
			};
		}),
	);
	function walk(time: number, moving = true) {
		const bob = moving ? 0.038 * Math.sin(tau * time) : 0;
		breathe?.(time);
		const blink = Math.abs(((time + 1.8) % 5.63) - 3.11);
		eyes.scale.y = moving ? 0.08 + 0.92 * ease(blink, 0, 0.123) : 1;
		body.position.y = high + bob;
		h.rotation.z = moving ? -0.087 + 0.058 * Math.sin(tau * time + 0.5) : 0;
		h.rotation.y = moving ? 0.09 * Math.sin(time * 1.2) : 0;
		for (const pose of legs) pose(time, bob, moving);
	}
	walk(0, kind === "living");
	return { g, horn, walk, feet };
}
