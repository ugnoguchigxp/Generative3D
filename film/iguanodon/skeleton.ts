import * as T from "three";
import { align, ball, group, rod, type P } from "./kit";
import { Fossil } from "./fossil";
import { fossilHand, forelimb, hindlimbs } from "./limbs";
import { skull } from "./skull";
import { joint, lattice, tail, trunk as vertebralColumn } from "./spine";
export function hand(parent: T.Object3D, side: number, skin = false) {
	if (!skin) return fossilHand(parent, side);
	const g = group(parent),
		c = 0x858553;
	ball(g, c, 0, 0, 0, 0.17, 0.1, 0.09);
	for (let i = -1; i <= 1; i++) {
		const x = i * 0.091;
		rod(g, c, [x * 0.78, -0.02, 0], [x, -0.235, 0], 0.059, 0.043);
		ball(g, c, x, -0.225, 0, 0.05, 0.05, 0.052);
		rod(g, c, [x, -0.242, 0], [x, -0.322, 0], 0.04, 0.046);
		ball(g, 0x493c2e, x, -0.327, 0.025, 0.052, 0.045, 0.084);
	}
	const s = side;
	for (let i = 0; i < 3; i++) {
		const start: P = [
			s * (-0.139 - i * 0.046),
			-0.04 - i * 0.065,
			0.01 + i * i * 0.008,
		];
		const end: P = [
			s * (-0.185 - i * 0.046),
			-0.105 - i * 0.065,
			0.01 + (i + 1) ** 2 * 0.008,
		];
		rod(g, c, start, end, 0.028, 0.023);
		ball(g, c, ...start, 0.032);
	}
	ball(g, c, 0.135 * s, -0.04, 0.01, 0.078);
	const spike = group(g, 0.151 * s, -0.051, 0.01);
	rod(spike, 0x4a3830, [0, 0, 0], [s * 0.32, -0.14, 0.02], 0.089, 0.006, 15);
	ball(spike, 0x69523a, 0, 0, 0, 0.082, 0.091, 0.084);
	return { g, spike };
}

// Make the bone surfaces once. Each mount owns its joint transforms and
// can be posed or clipped independently, even among the many finds underground.
function paired(make: (middle: Fossil, side: Fossil) => void) {
	const model = new T.Group(),
		middle = new Fossil(),
		side = new Fossil();
	make(middle, side);
	middle.mesh(model);
	const left = side.mesh(model),
		right = left.clone();
	right.scale.z = -1;
	model.add(right);
	return model;
}
function bones() {
	const body = paired(vertebralColumn),
		cranium = paired(skull);
	const root = new T.Group(),
		tip = new T.Group(),
		proximal = new Fossil(),
		distal = new Fossil();
	tail(proximal, false);
	tail(distal, true);
	proximal.mesh(root);
	distal.mesh(tip);
	const legs = hindlimbs();
	const tendons = new T.Group();
	const left = lattice().mesh(tendons),
		right = left.clone();
	right.scale.z = -1;
	tendons.add(right);
	return { body, cranium, root, tip, legs, tendons, arm: forelimb() };
}
let specimen: ReturnType<typeof bones> | undefined;
export function skeleton(parent: T.Object3D, tailSlope = 0, armScale = 1) {
	const parts = (specimen ??= bones());
	const g = group(parent),
		trunk = group(g, 0, 2.3);
	trunk.add(parts.body.clone());
	const head = group(trunk, 3.34, 0.422);
	const face = parts.cranium.clone();
	face.position.set(-3.34, -0.422, 0);
	head.add(face);
	const root = parts.root.clone(),
		tip = parts.tip.clone(),
		tendons = parts.tendons.clone();
	trunk.add(root);
	root.rotation.z = tailSlope;
	root.add(tip, tendons);
	tip.position.x = -joint;
	g.add(parts.legs.clone());
	const arms = [-1, 1].map((s) => {
		const arm = parts.arm.clone();
		arm.position.set(2.16, -0.5, s * 0.42);
		arm.scale.set(armScale, armScale, s * armScale);
		trunk.add(arm);
		return arm;
	});
	const rig = group(g);
	const cables = [-2.2, 0.3, 2.86].map((x) => ({
		x,
		line: rod(rig, 0x47332a, [0, 0, 0], [0, 1, 0], 0.042),
	}));
	function pose(angle: number, bend: number, ropes = false, braced = false) {
		trunk.rotation.z = angle;
		tip.rotation.z = bend;
		head.rotation.z = -angle * 0.88;
		for (const arm of arms) arm.rotation.z = -angle * 0.41;
		rig.visible = ropes;
		tendons.visible = braced;
		if (ropes)
			for (const { x, line } of cables) {
				const y = x < 0 ? 0 : 0.08;
				const px = x * Math.cos(angle) - y * Math.sin(angle),
					py = 2.3 + x * Math.sin(angle) + y * Math.cos(angle);
				align(line, [px, py, 0.08], [px, 7.35, 0.08]);
			}
	}
	pose(0, 0);
	return { g, pose };
}
