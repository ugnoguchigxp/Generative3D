import { PointLight, Vector3, type Object3D } from "three";
import { controlRocket } from "../../src/parts/rockets/three";
import { clamp, mix, smooth, type V } from "../../src/algorithms/vector";
import { randomOf } from "../../src/algorithms/random";
import { frameOf, motion, type Course, type Release } from "./motion";
import { mist, plume } from "./gas";
import { frost, type Frost } from "./frost";

type Jet = {
	part: string;
	port?: V;
	direction?: V;
	radius: number;
	length: number;
	power: (time: number) => number;
	cold?: boolean;
};
type Smoke = {
	start: number;
	end: number;
	radius: number;
	point: V;
	wind?: V;
	life?: number;
	part?: string;
};
type Plan = {
	course: Course;
	releases?: readonly Release[];
	seed?: number;
	jets?: readonly Jet[];
	floor?: number;
	altitude?: (time: number) => number;
	frost?: readonly Frost[];
	smoke?: readonly Smoke[];
	condensation?: {
		part: string;
		point: V;
		radius: number;
		start: number;
		end: number;
	};
};
export function engines(
	model: Object3D,
	stage: string,
	jet: Omit<Jet, "part">,
) {
	const parent = model.getObjectByName(stage);
	if (!parent) throw new RangeError("missing stage " + stage);
	const nozzles = parent.children.filter((child) => child.userData.outlet);
	if (!nozzles.length) throw new RangeError("no outlets on " + stage);
	return nozzles.map(({ name }) => ({ ...jet, part: name }));
}

/** Attach an assembled, unparented model. The caller owns its geometry and materials. */
export function flight(model: Object3D, plan: Plan) {
	if (model.parent) throw new RangeError("flight needs a standalone model");
	const initial = controlRocket(model);
	try {
		return prepare(model, plan, initial);
	} catch (error) {
		model.removeFromParent();
		initial.pose();
		throw error;
	}
}

function prepare(
	model: Object3D,
	plan: Plan,
	rig: ReturnType<typeof controlRocket>,
) {
	const seed = plan.seed ?? 1;
	const cond = plan.condensation;
	if (cond && !(cond.end > cond.start && cond.radius > 0))
		throw new RangeError("invalid condensation");
	const path = motion(model, plan.course, plan.releases ?? [], rig);
	const { root } = path;
	const gas = mist(
		root,
		64 +
			96 * (plan.smoke?.length ?? 0) +
			(plan.frost ?? []).reduce((sum, zone) => sum + (zone.patches ?? 72), 0),
	);
	const fire = mist(root, 2 * (plan.jets?.length ?? 0) + 1, true);
	const ice = (plan.frost ?? []).map((zone, i) => frost(path, zone, seed + i));
	const jets = (plan.jets ?? []).map((jet) => {
		const part = path.find(jet.part),
			port = jet.port ?? part.userData.outlet;
		const direction = new Vector3(...(jet.direction ?? [0, -1, 0]));
		if (
			!port ||
			direction.lengthSq() === 0 ||
			!(jet.radius > 0 && jet.length > 0)
		)
			throw new RangeError("invalid jet " + jet.part);
		const base = new Vector3(...port);
		const exhaust = plume(root, "plume-" + jet.part, !!jet.cold);
		return { jet, part, base, direction, exhaust };
	});
	const light = new PointLight(0xff9953, 0, 0, 2);
	if (jets.some(({ jet }) => !jet.cold)) root.add(light);
	const smoke = (plan.smoke ?? []).map(
		({ part, start, end, point, radius, life, wind = [1, 0, 0] }, index) => {
			const random = randomOf(seed, index, 39);
			if (!(end > start && radius > 0 && (life ?? 1) > 0))
				throw new RangeError("invalid smoke");
			const particles = Array.from({ length: 96 }, (_, i) => {
				const time = mix(start, end, (i + random()) / 96);
				const at = new Vector3(...point);
				if (part) at.applyMatrix4(path.at(part, time));
				const angle = random() * Math.PI * 2;
				const speed = radius * (0.72 + random() * 0.64);
				const v = new Vector3(...wind).add(
					new Vector3(
						Math.sin(angle),
						random() * 0.45,
						Math.cos(angle),
					).multiplyScalar(speed * (part ? 0.23 : 1)),
				);
				return {
					time,
					at,
					v,
					life: life ?? (part ? 1.9 : 5 + random() * 3),
					size: radius * (0.63 + random() * 0.92),
					phase: random() * 46,
				};
			});
			return (t: number) => {
				for (const { at, time, life, size, v, phase } of particles) {
					const age = t - time;
					if (age < 0 || age >= life) continue;
					const p = at.clone().addScaledVector(v, age);
					p.y += size * Math.sqrt(age) * 0.43;
					gas.puff(
						p,
						size * (0.18 + Math.sqrt(age) * 0.88),
						part ? 0xd6e9f1 : 0xccc6ba,
						(part ? 0.33 : 0.76) *
							smooth(0, 0.2, age) *
							(1 - smooth(0.4, 1, age / life)),
						phase + age * 0.18,
					);
				}
			};
		},
	);
	const ring = cond && path.find(cond.part);
	function draw(t: number) {
		path.draw(t);
		gas.clear();
		fire.clear();
		for (const block of ice) block.draw(t, gas);
		for (const release of smoke) release(t);
		if (cond && ring) {
			const f = clamp((t - cond.start) / (cond.end - cond.start));
			if (f > 0 && f < 1) {
				const matrix = frameOf(ring, root);
				for (let i = 0; i < 64; i++) {
					const a = i * 2.4,
						r = cond.radius * (0.88 + f * 1.1 + 0.21 * Math.sin(i * 33));
					const p = new Vector3(...cond.point)
						.add(
							new Vector3(
								r * Math.sin(a),
								-r * f + 0.31 * r * Math.cos(i),
								r * Math.cos(a),
							),
						)
						.applyMatrix4(matrix);
					gas.puff(
						p,
						r * 0.68,
						0xeef6ff,
						0.38 * Math.sin(Math.PI * f),
						i + 2 * f,
					);
				}
			}
		}
		const thin = 1 - Math.exp(-Math.max(0, plan.altitude?.(t) ?? 0) / 18000);
		let energy = 0;
		light.position.set(0, 0, 0);
		for (const { jet, part, base, direction, exhaust } of jets) {
			const amount = clamp(jet.power(t));
			const transform = frameOf(part, root);
			const p = base.clone().applyMatrix4(transform),
				d = direction.clone().transformDirection(transform);
			exhaust.show(
				t,
				p,
				d,
				amount,
				jet.radius,
				jet.length,
				thin,
				plan.floor ?? -1e8,
			);
			if (!amount) continue;
			const c = jet.cold ? 0xabcfff : 0xff9248;
			fire.puff(p, jet.radius * (jet.cold ? 8 : 3), c, amount * 0.72);
			if (!jet.cold) {
				const w = jet.radius ** 2 * amount;
				light.position.addScaledVector(p, w);
				energy += w;
				const hot = jet.length * 0.16 * amount;
				if (p.y + d.y * hot > (plan.floor ?? -Infinity))
					fire.puff(
						p.addScaledVector(d, hot),
						jet.radius * 6,
						c,
						amount * 0.39,
					);
			}
		}
		light.intensity = energy * 29;
		if (energy) light.position.divideScalar(energy);
		gas.commit();
		fire.commit();
	}
	draw(0);
	return {
		root,
		draw,
		dispose() {
			path.restore();
			gas.dispose();
			fire.dispose();
			for (const block of ice) block.dispose();
			for (const { exhaust } of jets) exhaust.dispose();
			light.dispose();
			root.clear();
		},
	};
}
