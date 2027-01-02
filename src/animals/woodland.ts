import type { MadeAnimal } from "./animal";
import { BONE_INDEX as B } from "./rig";
import { smooth } from "./paint-math";
import { woodlandHead } from "./woodland-head";
import { surfaceOf } from "./face";
import { blendJunctions } from "./wildlife";
import { speciesOf, woodlandEyeAngle } from "./species";

// Scale the torso and skull independently, then position the nose in
// shoulder-height units. "low" controls the height of the lower body.
const proportions: Record<
	string,
	{
		length: number;
		breadth: number;
		low: number;
		arch: number;
		noseY: number;
		noseZ: number;
		skullWidth: number;
		faceDepth: number;
		depth: number;
		headPitch: number;
	}
> = {
	fox: {
		length: 1.114,
		breadth: 0.99,
		low: 0.99,
		arch: 0.037,
		noseY: 1.036,
		noseZ: 1.734,
		skullWidth: 1.108,
		faceDepth: 1.17,
		depth: 1.24,
		headPitch: 0.159,
	},
	tanuki: {
		length: 1.149,
		breadth: 1.69,
		low: 0.735,
		arch: 0.119,
		noseY: 0.911,
		noseZ: 1.706,
		skullWidth: 1.412,
		faceDepth: 1.116,
		depth: 1.452,
		headPitch: 0.111,
	},
	boar: {
		length: 1.323,
		breadth: 1.874,
		low: 0.747,
		arch: 0.177,
		noseY: 0.581,
		noseZ: 1.827,
		skullWidth: 2.115,
		faceDepth: 1.88,
		depth: 2.145,
		headPitch: 0.489,
	},
	rabbit: {
		length: 0.822,
		breadth: 1.73,
		low: 0.593,
		arch: 0.129,
		noseY: 0.863,
		noseZ: 1.686,
		skullWidth: 0.904,
		faceDepth: 0.992,
		depth: 1.458,
		headPitch: 0.153,
	},
	squirrel: {
		length: 1.102,
		breadth: 1.491,
		low: 0.61,
		arch: 0.147,
		noseY: 0.88,
		noseZ: 1.725,
		skullWidth: 1.386,
		faceDepth: 1.385,
		depth: 1.624,
		headPitch: 0.086,
	},
	mouse: {
		length: 1.488,
		breadth: 2.087,
		low: 0.453,
		arch: 0.243,
		noseY: 0.509,
		noseZ: 2.254,
		skullWidth: 1.967,
		faceDepth: 1.736,
		depth: 2.282,
		headPitch: 0.141,
	},
};
// Independent nape and throat curves from the withers to the occiput.
// Each section gives upper Y/Z, lower Y/Z and half width. Cubic handles
// control how high the head is carried without kinking the throat.
type Section = [number, number, number, number, number];
const necks: Record<string, [Section, Section, Section, Section]> = {
	fox: [
		[1, 0.836, 0.49, 0.844, 0.211],
		[1.005, 1.126, 0.53, 1.203, 0.195],
		[1.341, 1.142, 0.978, 1.264, 0.186],
		[1.37, 1.374, 0.982, 1.431, 0.214],
	],
	tanuki: [
		[1.093, 0.852, 0.342, 0.87, 0.369],
		[1.123, 1.068, 0.35, 1.178, 0.358],
		[1.212, 1.036, 0.691, 1.151, 0.348],
		[1.263, 1.221, 0.747, 1.318, 0.312],
	],
	boar: [
		[1.11, 0.891, 0.399, 0.896, 0.324],
		[1.124, 1.037, 0.372, 1.138, 0.36],
		[1.122, 1.091, 0.451, 1.174, 0.344],
		[1.051, 1.25, 0.481, 1.321, 0.296],
	],
	rabbit: [
		[1.048, 0.717, 0.239, 0.731, 0.362],
		[0.951, 0.868, 0.267, 1.008, 0.349],
		[1.013, 0.99, 0.691, 1.104, 0.257],
		[1.206, 1.209, 0.728, 1.261, 0.215],
	],
	squirrel: [
		[1.062, 0.82, 0.293, 0.84, 0.308],
		[1.092, 0.98, 0.297, 1.106, 0.293],
		[1.178, 1.003, 0.668, 1.132, 0.266],
		[1.294, 1.221, 0.742, 1.277, 0.237],
	],
	mouse: [
		[1.036, 1.094, 0.167, 1.11, 0.429],
		[1.002, 1.278, 0.182, 1.447, 0.44],
		[1.061, 1.338, 0.291, 1.468, 0.394],
		[1.044, 1.564, 0.367, 1.669, 0.356],
	],
};
const bell = (x: number) => Math.exp(-x * x);
type Point = [number, number, number];

interface WoodlandCtx {
	a: MadeAnimal;
	name: string;
	fox: boolean;
	tanuki: boolean;
	boar: boolean;
	rabbit: boolean;
	squirrel: boolean;
	mouse: boolean;
	small: boolean;
	breadth: number;
	noseY: number;
	noseZ: number;
	width: number;
	youngScale: number;
	juvenile: number;
	profile: ReturnType<typeof woodlandHead>;
	Y: number;
	ex: number;
	ey: number;
	ez: number;
	kneeRise: number;
	kneeLead: number;
	thick: number;
	ty: number;
	tz: number;
	chord: number;
	collar: (point: Point, u: number, angle: number) => Point;
	face: (x: number, y: number, z: number) => Point;
	sweep: (t: number) => Point;
}

function mixPoint(v: Point, w: Point, t: number): Point {
	return [
		v[0] + (w[0] - v[0]) * t,
		v[1] + (w[1] - v[1]) * t,
		v[2] + (w[2] - v[2]) * t,
	];
}

// Rotate in the plane of the pinna, keeping the concavity of the
// original mesh. Lateral expansion is strongest around the ear bowl.
function woodlandEarPoint(
	ctx: WoodlandCtx,
	x: number,
	y: number,
	z: number,
	t: number,
): Point {
	const {
		a,
		fox,
		tanuki,
		boar,
		rabbit,
		squirrel,
		mouse,
		width,
		ex,
		ey,
		ez,
		face,
	} = ctx;
	const s = a.settled;
	const v = face(x, y, z),
		side = Math.sign(x);
	const axis = face(ex, ey, ez);
	if (!fox) {
		axis[1] += tanuki
			? 0.038
			: rabbit
				? 0.018
				: squirrel
					? 0.053
					: mouse
						? -0.004
						: 0.067;
		axis[2] += tanuki
			? 0.061
			: boar
				? 0.019
				: rabbit
					? 0.024
					: squirrel
						? 0.045
						: 0.068;
	}
	const anchor = face(
		ex + (rabbit ? 0.07 : boar ? 0.075 : 0.029) * t,
		ey + (rabbit ? 0.215 : boar ? 0.131 : 0.151) * t,
		ez + 0.02 * t,
	);
	const inner = Math.abs(v[0]) - anchor[0];
	const extension =
		(rabbit
			? 0.711
			: mouse
				? 0.38
				: tanuki
					? 0.181
					: fox
						? 0.265
						: boar
							? 0.241
							: 0.271) *
		(1 + 0.224 * (s.dials.ear_len ?? 0));
	const tilt = rabbit
		? 0.098
		: mouse
			? 0.172
			: boar
				? 0.194
				: tanuki
					? 0.038
					: fox
						? 0.078
						: 0.089;
	const flare = boar ? 1.628 : fox ? 1.396 : 1.06;
	const f = smooth(0.013, 0.317, t);
	const roundEar = mouse || tanuki || rabbit;
	const profile = mouse ? 0.248 : tanuki ? 0.091 : 0.124;
	const half =
		(rabbit ? 0.077 : 0.056) * (1 - 0.734 * smooth(0.525, 1, t)) * width;
	const envelope = Math.sqrt(Math.max(0.036, 1 - ((t - 0.561) / 0.48) ** 2));
	const earWidth = rabbit
		? envelope * (1 - 0.394 * smooth(0.672, 1, t))
		: envelope;
	const dx = inner * (roundEar ? (profile * earWidth) / half : flare);
	const target: Point = [
		side *
			(axis[0] + tilt * t + dx + (rabbit ? -0.043 : mouse ? 0.033 : 0) * f),
		axis[1] +
			extension * t +
			(v[1] - anchor[1]) * 0.578 -
			((dx * tilt) / extension) * (mouse ? 0.051 : tanuki ? 0.493 : 0.814),
		axis[2] +
			(v[2] - anchor[2]) * (rabbit ? 1.136 : boar ? 0.968 : 0.839) +
			(boar
				? 0.061
				: rabbit
					? -0.301
					: mouse
						? -0.134
						: tanuki
							? -0.043
							: squirrel
								? -0.092
								: -0.065) *
				t +
			(mouse
				? -0.597
				: tanuki
					? -0.156
					: rabbit
						? -0.364
						: boar
							? -0.683
							: fox
								? -0.158
								: -0.261) *
				dx,
	];
	return mixPoint(v, target, f);
}

function woodlandTailPoint(
	ctx: WoodlandCtx,
	t: number,
	angle: number,
	x: number,
	y: number,
	z: number,
): Point {
	const {
		a,
		fox,
		tanuki,
		boar,
		rabbit,
		squirrel,
		mouse,
		thick,
		ty,
		tz,
		chord,
		sweep,
	} = ctx;
	const { rest, shoulderHeight: h } = a;
	const end = 3 * B.tail5;
	const at = sweep(t),
		next = sweep(t + 0.002),
		dy = next[1] - at[1],
		dz = next[2] - at[2],
		l = Math.hypot(dy, dz);
	const r =
		(mouse
			? 0.038 - 0.029 * t
			: boar
				? 0.033 - 0.021 * t
				: rabbit
					? 0.162
					: fox
						? 0.138
						: tanuki
							? 0.181
							: 0.268) *
		thick *
		(mouse || boar
			? 1
			: rabbit
				? Math.sqrt(1 - ((t - 0.503) * 1.932) ** 2)
				: (tanuki
						? 0.781 + 0.304 * smooth(0, 0.433, t)
						: 0.518 + 0.598 * smooth(0, 0.44, t)) *
					(1 -
						(tanuki ? 0.786 : 0.856) *
							smooth(squirrel ? 0.717 : tanuki ? 0.623 : 0.589, 1, t)));
	let across = r * Math.sin(angle) * Math.sign(x),
		up = r * Math.cos(angle),
		along = 0;
	if (t > 0.999) {
		const oy = y - rest.tail[end + 1]! / h,
			oz = z - rest.tail[end + 2]! / h;
		const scale = r / (rabbit ? 0.066 : boar ? 0.02 : 0.047);
		across = x * scale;
		up = ((oz * ty - oy * tz) * scale) / chord;
		along = ((oy * ty + oz * tz) * scale) / chord;
	}
	at[0] += across * (squirrel ? 0.731 : 1);
	at[1] += (along * dy - up * dz) / l;
	at[2] += (along * dz + up * dy) / l;
	return at;
}

function shapeWoodlandTorso(
	ctx: WoodlandCtx,
	v: Point,
	x: number,
	y: number,
	z: number,
	u: number,
	angle: number,
	p: number,
): Point {
	const {
		fox,
		tanuki,
		boar,
		rabbit,
		squirrel,
		mouse,
		small,
		noseY,
		Y,
		profile,
		collar,
		face,
	} = ctx;
	const nape = bell((u - 0.699) / 0.112);
	const high = smooth(0.56, 1, y);
	const rump = bell((u - 0.193) / 0.262);
	v[1] +=
		high *
		(nape *
			(rabbit
				? 0.006
				: mouse
					? -0.017
					: squirrel
						? 0.081
						: tanuki
							? 0.093
							: 0) +
			(small ? 0.04 : tanuki ? 0.032 : 0) * bell((u - 0.45) / 0.35));
	v[0] *=
		1 +
		rump * (rabbit ? 0.176 : small ? 0.164 : boar ? 0.101 : 0.079) +
		(boar ? 0.212 : small ? 0.1 : tanuki ? 0.124 : 0.066) * nape;
	if (p === 1) {
		const skull = face(x, y, z);
		if (profile) {
			// Keep the original nose cap and ear attachments, but fit the
			// intervening rings to this species' profile and dorsal silhouette.
			const base = mixPoint(v, skull, smooth(0.686, 0.862, u));
			const pad = smooth(0.962, 0.995, u);
			skull[1] =
				noseY +
				(skull[1] - noseY) * (boar ? 1.24 : 1.029) -
				(boar ? -0.016 : 0.009) * pad;
			skull[0] *= boar ? 0.991 : rabbit ? 1.018 : tanuki ? 0.951 : 1.009;
			// The lips meet the back of the digging disc.
			if (boar) skull[2] += (0.256 * (skull[1] - noseY) - 0.029) * pad;
			v = mixPoint(
				collar(base, u, angle),
				profile.point(u, angle, skull),
				smooth(0.798, 0.865, u),
			);
		} else {
			const chin = smooth(0.011, -0.065, y - Y) * smooth(0.799, 0.9, u);
			const cheek = bell((u - 0.886) / 0.05) * bell((y - Y - 0.058) / 0.112);
			const bridge = bell((u - 0.947) / 0.05) * smooth(-0.024, 0.061, y - Y);
			const pad = bell((u - 0.974) / 0.033);
			skull[0] *= 1 + cheek * 0.083 + pad * 0.024;
			skull[1] += 0.057 * bridge - 0.021 * chin;
			skull[1] +=
				0.021 * smooth(0.043, 0.138, y - Y) * bell((u - 0.883) / 0.051);
			v = mixPoint(v, skull, smooth(0.686, 0.862, u));
			v[1] -= smooth(0.944, 0.996, u) * 0.038;
			v[0] +=
				x * 0.171 * bell((u - 0.867) / 0.049) * bell((y - Y - 0.035) / 0.069);
			v[1] -= 0.019 * bell((u - 0.929) / 0.04) * chin;
			v = collar(v, u, angle);
		}
	} else v = collar(v, u, angle);
	if (!fox) {
		// Blend the ruff and the withers continuously across the collar.
		const back = smooth(0.72, 1.021, v[1]);
		const shoulder = bell((u - 0.606) / 0.197);
		const belly = smooth(0.761, 0.38, v[1]) * bell((u - 0.336) / 0.188);
		v[1] +=
			back *
			shoulder *
			(tanuki
				? 0.129
				: rabbit
					? -0.023
					: mouse
						? 0.067
						: squirrel
							? 0.049
							: 0.047);
		if (rabbit) v[1] -= 0.047 * back * bell((u - 0.646) / 0.078);
		if (tanuki) {
			const flank = bell((u - 0.254) / 0.193);
			v[0] *= 1 + 0.136 * flank;
			v[1] += 0.039 * back * bell((u - 0.397) / 0.184);
			v[1] -= 0.074 * flank * smooth(0.772, 0.343, v[1]);
		}
		v[1] -= belly * (tanuki ? 0.058 : boar ? 0.092 : mouse ? 0.058 : 0);
		v[0] *= 1 + shoulder * (tanuki ? 0.092 : boar ? 0.105 : 0.038);
	}
	return v;
}

function shapeWoodlandLimb(
	ctx: WoodlandCtx,
	v: Point,
	j: number,
	x: number,
	z: number,
	angle: number,
	t: number,
	p: number,
) {
	const {
		a,
		fox,
		tanuki,
		boar,
		rabbit,
		squirrel,
		mouse,
		small,
		breadth,
		kneeRise,
		kneeLead,
	} = ctx;
	const { rest, normal, shoulderHeight: h } = a;
	const hind = p >= 6;
	const shin = smooth(0.223, 0.568, t);
	const muscle =
		bell((t - 0.188) / 0.212) *
		(hind
			? rabbit
				? 0.107
				: small
					? 0.073
					: boar
						? 0.052
						: 0.014
			: boar
				? 0.034
				: 0.009);
	const core =
		((hind ? rest.head[B.thigh_l * 3] : rest.head[B.upper_arm_l * 3])! / h) *
		Math.sign(x);
	v[0] -=
		(x - core) *
		shin *
		(breadth -
			(boar ? 1.299 : tanuki ? 1.294 : rabbit ? 1.416 : small ? 0.907 : 0.833));
	v[0] += muscle * normal[j]!;
	v[2] += muscle * normal[j + 2]!;
	if (!hind)
		v[2] -=
			0.019 * bell((t - 0.227) / 0.159) * smooth(0.022, -0.788, normal[j + 2]!);
	const side = Math.sign(x);
	const upper = bell((t - 0.181) / 0.207);
	const heel = bell((t - 0.627) / 0.12);
	const knee = bell((t - 0.356) / (hind && small ? 0.217 : 0.187));
	if (hind) {
		if (boar || tanuki) {
			v[1] += 0.078 * knee;
			v[2] += 0.026 * knee;
		}
		v[2] +=
			knee *
				(rabbit
					? 0.186
					: mouse
						? 0.079
						: squirrel
							? 0.086
							: boar
								? 0.012
								: 0.039) -
			heel * (small ? 0.011 : 0.009);
		if (small) {
			// Keep the hock pivot where the folding leg meets the planted foot.
			const calf = bell((t - 0.342) / 0.146) * smooth(0.586, 0.408, t);
			v[2] -=
				calf *
				(rabbit ? 0.144 : squirrel ? 0.089 : 0) *
				smooth(0.165, -0.052, z);
			const bend = bell((t - 0.327) / 0.237);
			const leading = smooth(0.217, 2.831, angle);
			v[1] += bend * kneeRise * (0.392 + 1.05 * leading);
			v[2] += bend * kneeLead * (0.184 + 0.653 * leading);
			v[2] -= bell((t - 0.517) / 0.122) * 0.033;
			if (rabbit) {
				const haunch = bell((t - 0.391) / 0.123) * smooth(0.576, 0.448, t);
				v[1] -= 0.079 * haunch;
				v[2] += 0.042 * haunch * leading;
			}
		}
		const outer = smooth(0.017, 0.173, Math.abs(x));
		v[0] +=
			side *
			outer *
			upper *
			(rabbit
				? 0.051
				: squirrel
					? 0.042
					: mouse
						? 0.028
						: boar
							? 0.035
							: 0.013);
		v[2] +=
			normal[j + 2]! *
			upper *
			(rabbit
				? 0.107
				: squirrel
					? 0.068
					: mouse
						? 0.081
						: boar
							? 0.048
							: tanuki
								? 0.038
								: 0.015);
	} else {
		v[2] += normal[j + 2]! * upper * (boar ? 0.063 : tanuki ? 0.041 : 0.013);
		v[2] -= knee * (small ? 0.022 : 0.016);
		v[2] += heel * (small ? 0.012 : 0.014);
	}
	if (rabbit) {
		// Carry the shin into a broad, reclining heel above the sole.
		if (hind) {
			const hock = bell((t - 0.631) / 0.114);
			v[1] -= 0.038 * hock;
			v[2] -=
				(0.043 * hock + 0.051 * smooth(0.685, 0.878, t)) *
				smooth(0.069, -0.07, z);
		} else {
			const wrist = bell((t - 0.622) / 0.188);
			v[2] += wrist * (0.014 * normal[j + 2]! - 0.012);
			v[0] += 0.013 * wrist * normal[j]!;
		}
	}
	const leg = bell((t - 0.528) / 0.209);
	v[2] +=
		normal[j + 2]! * leg * (boar ? 0.019 : tanuki ? 0.039 : fox ? 0.001 : 0);
	v[0] += normal[j]! * leg * (boar ? 0.016 : tanuki ? 0.021 : fox ? 0.005 : 0);
	if (t > 0.58) {
		// The ankle narrows into a sloping pastern. The foot widens towards
		// its toes, with a rounded heel and a flat weight-bearing surface.
		const foot = hind ? B.hind_foot_l : B.front_foot_l;
		const ankle = rest.head[3 * foot + 2]! / h;
		const pad = smooth(0.68, 0.927, t);
		const sole = smooth(0.917, 1, t);
		const forward = smooth(-0.029, boar ? 0.064 : 0.117, z - ankle);
		const backEdge = smooth(0.013, -0.05, z - ankle);
		const ahead =
			forward *
			(small && hind
				? rabbit
					? 0.338
					: 0.161
				: boar
					? 0.057
					: small
						? 0.104
						: tanuki
							? 0.05
							: 0.012);
		v[2] += pad * (ahead + backEdge * (fox || tanuki ? 0.017 : 0.009));
		v[2] -= sole * (0.027 * forward - 0.014 * backEdge);
		const instep = bell((t - 0.803) / 0.125);
		const rabbitFoot =
			(hind ? 0.034 : 0.024) + forward * (hind ? 0.026 : 0.018);
		v[1] +=
			instep *
			(boar
				? 0.021
				: mouse
					? 0.011
					: rabbit
						? rabbitFoot * (1 - sole)
						: 0.029) *
			(rabbit ? 1 : 1 - 0.807 * forward);
		const center = (rest.head[foot * 3]! / h) * breadth;
		const across =
			(Math.abs(v[0]) - center) / (boar ? 0.053 : rabbit ? 0.091 : 0.059);
		const cleft = boar
			? bell(across / 0.221)
			: bell(across / 0.099) + bell((Math.abs(across) - 0.421) / 0.107);
		const furrow = cleft * forward * pad;
		v[1] += furrow * (boar ? 0.014 : 0.005) * (1 - sole);
		v[2] -= furrow * (boar ? 0.033 : 0.009);
		v[0] -=
			side *
			pad *
			(mouse || squirrel ? 0.227 : 0.071) *
			(Math.abs(v[0]) - center);
	}
}

function fitWoodlandEyes(
	{
		a,
		name,
		profile,
		width,
		noseY,
		noseZ,
		youngScale,
		juvenile,
		fox,
		tanuki,
		rabbit,
		small,
	}: WoodlandCtx,
	same: Uint32Array,
) {
	const { settled: s, at, rest, anat, shoulderHeight: h } = a;
	const ray = surfaceOf(a);
	const eye = 3 * a.eye[0]!;
	const eyeX = profile ? profile.eye[0] * h : at[eye]! * width * 0.907;
	const eyeY = (profile?.eye[1] ?? noseY + 0.161) * h;
	const eyeZ = (profile?.eye[2] ?? noseZ - 0.191 * youngScale) * h;
	const axis = woodlandEyeAngle(name)!;
	const dx = Math.sin(axis),
		dz = Math.cos(axis);
	const radius =
		h *
		(profile?.radius ?? 0.035) *
		(1 + 0.11 * juvenile + 0.174 * (s.dials.eye_size ?? 0));
	if (profile) {
		// Fit a shallow socket in a vertical plane around the orbital rim.
		// Otherwise the eye follows the slope of the forehead and looks up.
		const [cx, , cz] = ray(
			eyeZ - 0.15 * h * dz,
			eyeY,
			axis,
			eyeX - 0.15 * h * dx,
		);
		for (let i = 0; i < same.length; i++) {
			if (anat[5 * i + 3] !== 1) continue;
			const j = i * 3,
				side = Math.sign(at[j]!);
			const x = Math.abs(at[j]!) - cx,
				y = at[j + 1]! - eyeY,
				z = at[j + 2]! - cz;
			const depth = x * dx + z * dz;
			const r = Math.hypot(x * dz - z * dx, y, depth * 0.622) / radius;
			const correction =
				smooth(2.16, 0.548, r) * (0.81 * depth + 0.097 * radius);
			at[j]! -= side * dx * correction;
			at[j + 2]! -= dz * correction;
		}
	}
	for (const b of [B.eye_l, B.eye_r]) {
		const j = b * 3;
		const dy = eyeY - rest.head[j + 1]!;
		rest.head[j + 1] = eyeY;
		rest.tail[j + 1]! += dy;
	}
	for (const i of new Set(a.eye)) {
		const k = i * 5,
			side = anat[k + 4]!,
			u = anat[k]!,
			r = anat[k + 2]!;
		const arc = Math.sign(anat[k + 1]!) * Math.sqrt(Math.max(0, r * r - u * u));
		const y =
			eyeY +
			radius *
				((rabbit
					? 0.902
					: small
						? 0.94
						: fox
							? 0.595
							: tanuki
								? 0.759
								: 0.824) *
					arc *
					(1 - 0.18 * u * u) +
					(fox ? 0.231 : 0.087) * u);
		const point = ray(
			eyeZ - radius * u * dx - 0.121 * h * dz,
			y,
			side * axis,
			side * (eyeX + radius * u * dz - 0.121 * h * dx),
		);
		const dome =
			h * 0.002 + radius * (small ? 0.363 : fox ? 0.234 : 0.36) * (1 - r * r);
		point[0] += side * dx * dome;
		point[2] += dz * dome;
		at.set(point, 3 * i);
	}
	if (profile) {
		// Rotate each eye about the centre behind its corneal apex.
		const centre = 3 * a.eye[0]!;
		for (const [bone, sign] of [
			[B.eye_l, 1],
			[B.eye_r, -1],
		] as const) {
			const j = bone * 3;
			const x = sign * (Math.abs(at[centre]!) - dx * radius);
			const z = at[centre + 2]! - dz * radius;
			rest.tail[j]! += x - rest.head[j]!;
			rest.tail[j + 2]! += z - rest.head[j + 2]!;
			rest.head[j] = x;
			rest.head[j + 2] = z;
		}
	}
}

// A common skeleton lets the existing gait solver work in metres on
// animals of very different sizes. All measurements here are in shoulder heights.
export function shapeWoodland(a: MadeAnimal, same: Uint32Array) {
	const { settled: s, at, rest, anat, shoulderHeight: h } = a;
	const name = s.mixWith && s.mixAmount >= 0.5 ? s.mixWith : s.species;
	if (!Object.hasOwn(proportions, name)) return false;
	const fox = name === "fox",
		tanuki = name === "tanuki",
		boar = name === "boar",
		rabbit = name === "rabbit",
		squirrel = name === "squirrel",
		mouse = name === "mouse";
	const small = rabbit || squirrel || mouse;
	rest.groundPose = {
		graze: boar ? 0.511 : mouse ? 0.414 : rabbit ? 1.071 : 0.972,
		lie: boar ? -0.27 : mouse ? 0.002 : 0.217,
		hock: fox ? -1.589 : small ? -1.243 : -1.395,
	};
	if (fox || tanuki) rest.tailClearance = h * (fox ? 0.203 : 0.225);
	const juvenile = smooth(0.92, 0.05, s.age);
	const {
		length,
		breadth,
		low,
		arch,
		noseY,
		noseZ,
		skullWidth,
		faceDepth,
		depth,
		headPitch,
	} = proportions[name]!;
	const shoulderLead = rabbit ? 0.136 : 0;
	const profile = woodlandHead(name, s, noseY, noseZ + shoulderLead, juvenile);
	const Y = rest.tail[3 * B.head + 1]! / h,
		Z = rest.tail[3 * B.head + 2]! / h;
	const width = skullWidth * (1 + 0.092 * juvenile);
	const youngScale = 1 - 0.092 * juvenile;
	const faceLen = depth * youngScale;
	const ear = 3 * B.ear_l_1,
		ex = rest.head[ear]! / h,
		ey = rest.head[ear + 1]! / h,
		ez = rest.head[ear + 2]! / h;
	const haunch = rabbit
		? 0.284
		: mouse
			? 0.287
			: squirrel
				? 0.173
				: tanuki
					? 0.149
					: boar
						? 0.146
						: 0.052;
	const kneeRise = rabbit ? 0.119 : squirrel ? 0.093 : mouse ? 0.071 : 0;
	const kneeLead = rabbit ? 0.132 : squirrel ? 0.085 : mouse ? 0.059 : 0;
	function body(x: number, y: number, z: number): Point {
		const high = smooth(0.49, 1, y);
		const rear = smooth(0.383, -0.221, z);
		const hump = boar
			? bell((z - 0.586) / 0.539)
			: bell((z - (mouse ? 0.239 : 0.177)) / (small ? 0.557 : 0.479));
		const slope = boar
			? 0.078
			: rabbit
				? 0.071
				: small
					? 0.123
					: tanuki
						? 0.086
						: 0.049;
		const hip = bell((y - 0.712) / 0.398) * smooth(0.176, 0.611, y);
		const back =
			arch * hump -
			slope * rear +
			(mouse ? -0.081 : squirrel ? -0.056 : boar ? -0.024 : 0);
		const belly =
			(boar
				? 0.156
				: mouse
					? 0.092
					: tanuki
						? 0.064
						: rabbit
							? 0.127
							: squirrel
								? 0.076
								: 0) *
			bell((z - 0.299) / 0.421) *
			bell((y - 0.513) / 0.251);
		return [
			x * breadth * (1 + rear * (small ? 0.176 : 0.076)),
			y * (low + (1 - low) * smooth(0.413, 1.022, y)) +
				high * back -
				belly * smooth(0.122, 0.406, y),
			z * length - haunch * rear * hip + shoulderLead * smooth(0.145, 0.751, z),
		];
	}
	function collar(point: Point, u: number, angle: number): Point {
		const f = smooth(0.614, 0.716, u) * smooth(0.887, 0.815, u);
		if (f === 0) return point;
		const [a0, b0, c0, d0] = necks[name]!;
		const t = (u - 0.614) / 0.273,
			r = 1 - t;
		const curve = (i: number) =>
			a0[i]! * r ** 3 + 3 * (b0[i]! * r + c0[i]! * t) * t * r + d0[i]! * t ** 3;
		const high = 0.5 + 0.5 * Math.cos(angle);
		const thickness = 1 + (s.dials.neck_thick ?? 0) * 0.131;
		const target: Point = [
			Math.sign(point[0]) * Math.sin(angle) * curve(4) * thickness,
			curve(0) * high + curve(2) * (1 - high),
			curve(1) * high + curve(3) * (1 - high) + shoulderLead,
		];
		return mixPoint(point, target, f * 0.94);
	}
	function face(x: number, y: number, z: number): Point {
		const fore = smooth(-0.235, -0.018, z - Z);
		return [
			x *
				width *
				(1 -
					(mouse
						? 0.265
						: fox
							? 0.209
							: rabbit
								? -0.258
								: boar
									? -0.085
									: tanuki
										? 0.113
										: 0.082) *
						fore),
			noseY + (y - Y) * faceDepth + headPitch * (Z - z),
			noseZ + shoulderLead + (z - Z) * faceLen,
		];
	}
	const tailBase = body(
		0,
		rest.head[3 * B.tail1 + 1]! / h,
		rest.head[3 * B.tail1 + 2]! / h,
	);
	tailBase[1] -= mouse ? 0.181 : rabbit ? 0.203 : tanuki ? 0.051 : 0;
	const sweep = (t: number): Point => {
		const y = tailBase[1],
			z = tailBase[2];
		const turn = (s.tail.curl - speciesOf(name).tail.curl) * t * t;
		if (squirrel)
			return [
				0,
				y +
					1.132 * smooth(0.024, 0.795, t) -
					0.183 * smooth(0.721, 1, t) +
					turn * 0.187,
				z - 0.563 * Math.sin(t * 4.473) + 0.463 * t * t,
			];
		if (mouse)
			return [
				0.32 * Math.sin(5 * t) * t,
				y * (1 - 0.874 * smooth(-0.132, 0.87, t)) + 0.057 * t + turn * 0.116,
				z - 1.988 * t,
			];
		if (rabbit) return [0, y - 0.103 + 0.12 * t + turn * 0.05, z - 0.257 * t];
		if (boar)
			return [
				0.045 * t,
				y - 0.443 * t + turn * 0.11,
				z - 0.107 * t - 0.048 * Math.sin(t * 3.35),
			];
		return [
			0,
			y -
				(fox ? 0.595 : 0.509) * smooth(-0.19, 0.882, t) +
				(fox ? 0.078 : 0.017) * t ** 4 +
				turn * 0.413,
			z - (fox ? 1.341 : 0.621) * t,
		];
	};
	const thick =
		1 +
		0.31 * (s.dials.tail_thick ?? 0) +
		0.65 * (s.tail.bushiness - speciesOf(name).tail.bushiness);
	const end = 3 * B.tail5;
	const ty = (rest.tail[end + 1]! - rest.head[end + 1]!) / h,
		tz = (rest.tail[end + 2]! - rest.head[end + 2]!) / h;
	const chord = Math.hypot(ty, tz);
	const ctx: WoodlandCtx = {
		a,
		name,
		fox,
		tanuki,
		boar,
		rabbit,
		squirrel,
		mouse,
		small,
		breadth,
		noseY,
		noseZ,
		width,
		youngScale,
		juvenile,
		profile,
		Y,
		ex,
		ey,
		ez,
		kneeRise,
		kneeLead,
		thick,
		ty,
		tz,
		chord,
		collar,
		face,
		sweep,
	};
	for (let i = 0; i < same.length; i++) {
		if (same[i] !== i) continue;
		const j = i * 3,
			k = i * 5;
		const x = at[j]! / h,
			y = at[j + 1]! / h,
			z = at[j + 2]! / h;
		const u = anat[k]!,
			angle = anat[k + 1]!,
			t = anat[k + 2]!,
			p = anat[k + 3]!;
		let v = body(x, y, z);
		if (p === 8) continue;
		if (p === 2) v = woodlandEarPoint(ctx, x, y, z, t);
		if (p === 3)
			v = mixPoint(
				v,
				woodlandTailPoint(ctx, t, angle, x, y, z),
				smooth(0.003, mouse ? 0.132 : 0.207, t),
			);
		if (p <= 1) v = shapeWoodlandTorso(ctx, v, x, y, z, u, angle, p);
		else if (p >= 4) shapeWoodlandLimb(ctx, v, j, x, z, angle, t, p);
		for (let q = 0; q < 3; q++) at[j + q] = h * v[q]!;
	}

	for (let i = 0; i < same.length; i++)
		if (same[i] !== i)
			for (let k = 0; k < 3; k++) at[3 * i + k] = at[3 * same[i]! + k]!;
	for (const data of [rest.head, rest.tail]) {
		for (let b = 0; b < data.length / 3; b++) {
			const i = b * 3,
				x = data[i]! / h,
				y = data[i + 1]! / h,
				z = data[i + 2]! / h;
			let v = body(x, y, z);
			const end = data === rest.tail ? 1 : 0;
			if ((boar || tanuki) && (b + end === B.shin_l || b + end === B.shin_r)) {
				v[1] += 0.108;
				v[2] += 0.032;
			}
			if (small && (b + end === B.shin_l || b + end === B.shin_r)) {
				v[1] += 0.105 + kneeRise;
				v[2] += 0.045 + kneeLead;
			}
			if (b >= B.tail1 && b <= B.tail5) v = sweep((b - B.tail1 + end) / 5);
			else if (b >= B.ear_l_1 && b <= B.ear_r_3)
				v = woodlandEarPoint(ctx, x, y, z, (((b - B.ear_l_1) % 3) + end) / 3);
			else if (b >= B.head && b <= B.eye_r) v = face(x, y, z);
			else if (b === B.neck2 || b === B.neck1)
				v = mixPoint(v, face(x, y, z), 0.5 * (b - B.neck1 + end));
			for (let q = 0; q < 3; q++) data[i + q] = v[q]! * h;
		}
	}
	if (fox) rest.tail[B.head * 3 + 1]! -= 0.038 * h;
	blendJunctions(a, same, 1, true);
	fitWoodlandEyes(ctx, same);
	a.joints.set(rest.head);
	return true;
}
