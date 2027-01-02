/** A brief warm graphic and soft wisp for the cut at the decisive beat. */
import {
	AdditiveBlending,
	CanvasTexture,
	Sprite,
	SpriteMaterial,
	type Vector3Tuple,
} from "three";
import { smooth } from "../../src/algorithms/vector";

function image(paint: (ink: CanvasRenderingContext2D) => void) {
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = 128;
	paint(canvas.getContext("2d")!);
	return new CanvasTexture(canvas);
}

export function stageFlash() {
	const burst = image((ink) => {
		const glow = ink.createRadialGradient(64, 64, 2, 64, 64, 62);
		glow.addColorStop(0, "#fff5cb");
		glow.addColorStop(0.26, "#ffc758b3");
		glow.addColorStop(1, "#ff662200");
		ink.fillStyle = glow;
		ink.fillRect(0, 0, 128, 128);
		ink.fillStyle = "#fff5d7";
		ink.beginPath();
		for (let i = 0; i < 16; i++) {
			const a = (i * Math.PI) / 8;
			const r = [49, 12, 27, 10, 58, 11, 38, 13][i % 8]!;
			ink.lineTo(64 + r * Math.cos(a), 64 + r * Math.sin(a));
		}
		ink.closePath();
		ink.fill();
	});
	const mist = image((ink) => {
		for (const [x, y, r] of [
			[47, 70, 22],
			[72, 56, 28],
			[77, 80, 21],
		]) {
			const glow = ink.createRadialGradient(x!, y!, 0, x!, y!, r!);
			glow.addColorStop(0, "#dbccad68");
			glow.addColorStop(1, "#dbccad00");
			ink.fillStyle = glow;
			ink.fillRect(0, 0, 128, 128);
		}
	});
	const flash = new Sprite(
		new SpriteMaterial({
			map: burst,
			blending: AdditiveBlending,
			depthWrite: false,
		}),
	);
	const smoke = new Sprite(
		new SpriteMaterial({ map: mist, depthWrite: false }),
	);
	const dust = [0, 1].map(
		() =>
			new Sprite(
				new SpriteMaterial({ map: mist, color: "#cfad80", depthWrite: false }),
			),
	);
	return {
		flash,
		smoke,
		dust,
		set(
			after: number,
			point: Vector3Tuple,
			origin: Vector3Tuple,
			contacts: readonly {
				after: number;
				at: readonly [number, number, number];
			}[],
		) {
			flash.visible = after >= 0 && after < 0.058;
			flash.position.set(...point);
			flash.material.opacity = 1 - smooth(0, 0.065, after);
			flash.scale.set(0.43, 0.29, 1);
			smoke.visible = after >= 0.038 && after < 0.82;
			const grow = smooth(0.038, 0.62, after);
			smoke.position.set(...origin);
			smoke.position.x += 0.11 * grow;
			smoke.position.y += 0.135 * grow;
			smoke.material.opacity =
				smooth(0.025, 0.14, after) * (1 - smooth(0.15, 0.82, after));
			smoke.scale.setScalar(0.14 + 0.44 * grow);
			for (const [i, puff] of dust.entries()) {
				const { after: beat, at } = contacts[i]!;
				const since = after - beat;
				const spread = smooth(0, 0.63, since);
				puff.visible = since >= 0 && since < 0.92;
				puff.position.set(...at);
				puff.position.y += 0.045 + 0.095 * spread;
				puff.position.x += 0.12 * spread;
				puff.scale.set(
					0.1 + (0.55 + 0.23 * i) * spread,
					0.1 + 0.29 * spread,
					1,
				);
				puff.material.opacity =
					smooth(0, 0.085, since) * (1 - smooth(0.15, 0.92, since));
			}
		},
		dispose() {
			flash.material.dispose();
			smoke.material.dispose();
			for (const puff of dust) puff.material.dispose();
			burst.dispose();
			mist.dispose();
		},
	};
}
