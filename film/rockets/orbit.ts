import { DirectionalLight, Group, HemisphereLight, Vector3 } from "three";
import { randomOf } from "../../src/algorithms/random";
import { clamp, smooth, type V } from "../../src/algorithms/vector";
import { mist } from "./gas";

/** The night side keeps a cool fill. The key and the reflected earth light are independent. */
export function orbitLight(
	sun: V,
	day: (t: number) => number,
	earth: (t: number) => number,
) {
	const root = new Group(),
		key = new DirectionalLight(0xfff3df),
		bounce = new DirectionalLight(0x85bbff),
		fill = new HemisphereLight(0xb9dafa, 0x797f98, 0.44);
	key.position.fromArray(sun);
	bounce.position.set(1, -2, 0.7);
	root.add(key, bounce, fill, key.target, bounce.target);
	function draw(t: number) {
		key.intensity = clamp(day(t)) * 2.76;
		bounce.intensity = clamp(earth(t)) * 1.45;
	}
	draw(0);
	return {
		root,
		draw,
		dispose() {
			root.removeFromParent();
			key.dispose();
			bounce.dispose();
			fill.dispose();
			root.clear();
		},
	};
}

type Entry = {
	position: (time: number) => V;
	strength: (time: number) => number;
	radius: number;
	trail: number;
	breakup?: number;
	seed?: number;
	face?: (time: number) => V;
};
export function reentry({
	position,
	strength,
	radius,
	trail,
	breakup,
	seed = 1,
	face,
}: Entry) {
	if (!(radius > 0 && trail > 0)) throw new RangeError("invalid wake");
	const root = new Group(),
		mistLight = mist(root, 850, true),
		random = randomOf(seed, 83);
	const bits =
		breakup === undefined
			? []
			: Array.from({ length: 45 }, () => ({
					start: breakup + random() * 0.75,
					life: 1 + random() * 1.65,
					side: (random() - 0.5) * 6,
					up: (random() - 0.5) * 6,
					delay: random() * 0.85,
					brightness: 0.12 + random() ** 2 * 0.9,
				}));
	const at = (t: number) => new Vector3(...position(t));
	function draw(t: number) {
		mistLight.clear();
		const head = at(t),
			velocity = head
				.clone()
				.sub(at(t - 0.01))
				.normalize();
		const side = new Vector3()
			.crossVectors(
				velocity,
				Math.abs(velocity.z) < 0.9
					? new Vector3(0, 0, 1)
					: new Vector3(0, 1, 0),
			)
			.normalize();
		const up = new Vector3().crossVectors(side, velocity);
		const power = (s: number) =>
			clamp(strength(s)) *
			(breakup === undefined ? 1 : 1 - smooth(breakup, breakup + 1, s));
		const brightness = power(t),
			hot = breakup !== undefined;
		const glow = mistLight.puff;
		glow(head, radius * 9, hot ? 0xff5620 : 0xffbd84, 0.38 * brightness);
		glow(head, radius * 2.6, 0xff9c47, brightness);
		glow(head, radius * 1.32, 0xfff5cd, brightness);
		if (face) {
			const forward = new Vector3(...face(t)).normalize();
			const tangent = new Vector3()
				.crossVectors(
					forward,
					Math.abs(forward.z) < 0.9
						? new Vector3(0, 0, 1)
						: new Vector3(0, 1, 0),
				)
				.normalize();
			for (let i = -14; i <= 14; i++) {
				const a = i / 10;
				glow(
					head
						.clone()
						.addScaledVector(tangent, radius * Math.sin(a))
						.addScaledVector(forward, radius * Math.cos(a)),
					radius * 0.47,
					0xff8e36,
					0.46 * brightness,
				);
			}
		}
		for (let i = 0; i < 200; i++) {
			const f = i / 200,
				s = t - f * trail;
			const p = at(s),
				a = power(s) * (1 - f) ** 1.6;
			glow(p, radius * (0.6 + f), hot ? 0xff802b : 0xb8deff, 0.47 * a);
			glow(p, radius * (1.5 + f * 3), 0xff6230, 0.083 * a);
		}
		for (const b of bits) {
			for (let j = 0; j < 9; j++) {
				const dt = t - b.start - j * 0.048;
				if (dt <= 0 || dt >= b.life) continue;
				const fade =
					smooth(0, 0.12, dt) *
					(1 - smooth(0.45, 1, dt / b.life)) *
					b.brightness *
					1.35 *
					(1 - j / 9) *
					clamp(strength(b.start));
				const p = at(b.start + dt * (1 - b.delay * 0.91))
					.addScaledVector(side, b.side * dt * radius)
					.addScaledVector(up, b.up * dt * radius);
				glow(p, radius * (j ? 0.48 : 1.2), 0xffbb65, fade);
				if (!j) glow(p, radius * 3, 0xff6422, 0.39 * fade);
			}
		}
		mistLight.commit();
	}
	return {
		root,
		draw,
		dispose() {
			mistLight.dispose();
			root.removeFromParent();
		},
	};
}
