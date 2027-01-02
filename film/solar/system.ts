import * as T from "three";
import { bodies, type Name } from "../../src/algorithms/solar/bodies";
import { orbits, type System } from "./orbits";
import { drawBody, type solarTextures } from "../../src/parts/solar/three";
import type { Shot } from "./index";

export function systemView(textures: ReturnType<typeof solarTextures>) {
	const scene = new T.Scene(),
		camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 16);
	const objects = new Map<Name, ReturnType<typeof drawBody>>();
	function clear() {
		for (const o of objects.values()) o.dispose();
		objects.clear();
		positions.clear();
	}
	const positions = new Map<Name, [number, number]>();
	function draw(
		renderer: T.WebGLRenderer,
		c: CanvasRenderingContext2D,
		s: Shot,
		center: System,
		w: number,
		h: number,
	) {
		const angle = (s.lon * Math.PI) / 180,
			tilt = (s.lat * Math.PI) / 180;
		const wide = 1.14 * (0.78 / s.diameter);
		camera.left = -wide * Math.max(1, w / h);
		camera.right = -camera.left;
		camera.top = wide * Math.max(1, h / w);
		camera.bottom = -camera.top;
		camera.position.setFromSphericalCoords(5, Math.PI / 2 - tilt, angle);
		camera.lookAt(0, 0, 0);
		camera.updateProjectionMatrix();
		camera.updateMatrixWorld();
		const screen = (p: T.Vector3): [number, number] => {
			const v = p.clone().project(camera);
			return [((1 + v.x) * w) / 2, ((1 - v.y) * h) / 2];
		};
		const entries = orbits(center, s.time, s.guide, (s.displayScale - 1) / 49);
		const dir = camera.position.clone().normalize();
		positions.clear();
		for (const it of entries) {
			const { name, at, path, radius } = it;
			let o = objects.get(name);
			if (!o) {
				o = drawBody(name, textures, 7, 0);
				objects.set(name, o);
				scene.add(o.object);
			}
			o.object.position.set(...at);
			o.object.scale.setScalar(radius);
			o.object.rotation.set(0, it.spin, -it.tilt, "ZXY");
			const inv = o.object.quaternion.clone().invert();
			const sun =
				center === "sun" && path > 0
					? o.object.position.clone().normalize().negate()
					: new T.Vector3(-0.94, 0.22, 0.25).normalize();
			o.update({
				eye: dir.clone().applyQuaternion(inv),
				parallelView: true,
				lightDir: sun.applyQuaternion(inv),
				caster: new T.Vector4(0, 0, 0, 0),
				solarAngle: 0.00465,
				solarRange: 1e6,
				airDepth: name === "sun" ? 1 : bodies[name].air * 0.16,
				airHeight: name === "sun" ? 0.026 : 0.011,
				thin: 0.04,
				exposure: s.exposure,
				fillLight: s.fill,
				shadow: 1,
				cloudOpacity: 1,
				clouds: name === "earth" ? 0.3 : 0,
				drift: 0,
				cloudShadow: 0.35,
				cloudHeight: 0.01,
				shine: 0.2,
				seaIce: 0.6,
				lights: 0,
				clockTime: s.time,
				grid: 0,
				ringShade: 1,
				opacity: 1,
				contrast: 1,
				relief: 1,
			});
			positions.set(name, screen(o.object.position));
			if (path) {
				c.beginPath();
				for (let i = 0; i <= 240; i++) {
					const a = (i * Math.PI) / 120;
					c.lineTo(
						...screen(new T.Vector3(path * Math.cos(a), 0, path * Math.sin(a))),
					);
				}
				c.strokeStyle = "#8aa9c546";
				c.lineWidth = 1;
				c.stroke();
			}
		}
		renderer.render(scene, camera);
		c.textAlign = "center";
		c.font = "12px system-ui";
		c.fillStyle = "#d2e1ef";
		for (const [name, [x, y]] of positions)
			c.fillText(bodies[name].label, x, y + (name === center ? 39 : 24));
	}
	return { draw, clear, positions };
}
