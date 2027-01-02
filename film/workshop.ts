import * as T from "three";
export type XYZ = [number, number, number];
export type Finish = number | T.Material;
export const vec = (...p: XYZ) => new T.Vector3(...p);
export const mix = (a: number, b: number, f: number) => a + (b - a) * f;
export function group(g: T.Object3D, x = 0, y = 0, z = 0) {
	const o = new T.Group();
	o.position.set(x, y, z);
	g.add(o);
	return o;
}
export function lens(
	camera: T.PerspectiveCamera,
	eye: XYZ,
	target: XYZ,
	angle: number,
	dy = 0,
) {
	camera.clearViewOffset();
	camera.fov = angle;
	camera.up.set(0, 1, 0);
	camera.position.set(...eye);
	camera.lookAt(...target);
	if (dy) camera.setViewOffset(1920, 1080, 0, -dy, 1920, 1080);
	camera.updateProjectionMatrix();
	camera.updateMatrixWorld(true);
}
export const plain = (c: number) => new T.MeshBasicMaterial({ color: c });
export function art(image: HTMLImageElement) {
	const map = new T.Texture(image);
	map.colorSpace = T.SRGBColorSpace;
	map.anisotropy = 4;
	map.needsUpdate = true;
	return new T.MeshBasicMaterial({ map });
}
export function texture(seed: number, wood: boolean) {
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = 512;
	const c = canvas.getContext("2d")!,
		pixels = c.createImageData(512, 512);
	for (let y = 0; y < 512; y++)
		for (let x = 0; x < 512; x++) {
			const i = (y * 512 + x) * 4;
			seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
			const v =
				y +
				Math.sin(x * 0.012) * 2.6 * Math.sin(y * 0.11) +
				Math.sin(x * 0.024 + y * 0.02) * 1.5;
			const wave = wood
				? 12 * Math.sin(v * 0.57) +
					6 * Math.sin(v * 2.5) +
					7 * Math.cos(v * 0.17)
				: 4 * Math.sin(x * 0.05 + y * 0.07) * Math.sin(x * 0.11 - y * 0.14);
			const col = 225 + wave + (seed / 4294967296 - 0.5) * (wood ? 17 : 29);
			pixels.data.set([col, col, col, 255], i);
		}
	c.putImageData(pixels, 0, 0);
	const tex = new T.CanvasTexture(canvas);
	tex.colorSpace = T.SRGBColorSpace;
	return tex;
}
export function workshop() {
	const woods = texture(1609, true),
		stone = texture(1420, false);
	const materials = new Map<number, T.Material>();
	const unit = new T.BoxGeometry(),
		cylinder = new T.CylinderGeometry(1, 1, 1, 20),
		ball = new T.SphereGeometry(1, 18, 12);
	const made = new Set<T.BufferGeometry>();
	const finishes = new Set<T.Material>();
	const finish = (m: Finish) => {
		if (typeof m !== "number") return m;
		let mat = materials.get(m);
		if (!mat) {
			mat = new T.MeshStandardMaterial({
				color: m,
				roughness: 0.8,
				map: stone,
			});
			materials.set(m, mat);
		}
		return mat;
	};
	const timber = (color: number) =>
		new T.MeshStandardMaterial({ map: woods, color, roughness: 0.6 });
	const honey = timber(0xc4935e),
		oak = timber(0x906047),
		dark = timber(0x58392b);
	const brass = new T.MeshStandardMaterial({
		color: 0xe3ae63,
		metalness: 0.27,
		roughness: 0.34,
	});
	const glass = new T.MeshPhysicalMaterial({
		color: 0x9dcfd4,
		transparent: true,
		opacity: 0.16,
		depthWrite: false,
		side: T.DoubleSide,
	});
	function mesh(
		g: T.Object3D,
		geo: T.BufferGeometry,
		m: Finish,
		x: number,
		y: number,
		z: number,
	) {
		const material = finish(m);
		made.add(geo);
		finishes.add(material);
		const o = new T.Mesh(geo, material);
		o.position.set(x, y, z);
		g.add(o);
		o.castShadow = !material.transparent;
		o.receiveShadow = true;
		return o;
	}
	function box(
		g: T.Object3D,
		m: Finish,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
	) {
		const o = mesh(g, unit, m, x, y, z);
		o.scale.set(w, h, d);
		return o;
	}
	function orb(
		g: T.Object3D,
		m: Finish,
		x: number,
		y: number,
		z: number,
		r: number,
	) {
		const o = mesh(g, ball, m, x, y, z);
		o.scale.setScalar(r);
		return o;
	}
	function disc(
		g: T.Object3D,
		m: Finish,
		x: number,
		y: number,
		z: number,
		r: number,
		h: number,
	) {
		const o = mesh(g, cylinder, m, x, y, z);
		o.scale.set(r, h, r);
		return o;
	}
	function hoop(
		g: T.Object3D,
		m: Finish,
		x: number,
		y: number,
		z: number,
		r: number,
		d: number,
	) {
		return mesh(g, new T.TorusGeometry(r, d, 10, 56), m, x, y, z);
	}
	function rod(g: T.Object3D, m: Finish, a: XYZ, b: XYZ, r: number) {
		const o = mesh(g, cylinder, m, 0, 0, 0);
		function move(from: XYZ, to: XYZ, part = 1) {
			const x = vec(...from),
				v = vec(...to).sub(x);
			o.visible = part > 0.001 && v.lengthSq() > 1e-9;
			o.position.copy(x).addScaledVector(v, part / 2);
			o.scale.set(r, Math.max(1e-6, v.length() * part), r);
			if (o.visible)
				o.quaternion.setFromUnitVectors(vec(0, 1, 0), v.normalize());
		}
		move(a, b);
		return { o, move };
	}
	function frame(g: T.Object3D, picture: T.Material, w: number, h: number) {
		box(g, dark, 0, 0, -0.025, w + 0.115, h + 0.115, 0.05);
		box(g, brass, 0, 0, 0.003, w + 0.035, h + 0.035, 0.012);
		box(g, 0x443427, 0, 0, 0.012, w + 0.014, h + 0.014, 0.01);
		for (const i of [-1, 1]) {
			box(g, brass, 0, i * (h / 2 + 0.044), 0.002, w + 0.099, 0.006, 0.008);
			box(g, brass, i * (w / 2 + 0.046), 0, 0.002, 0.006, h + 0.088, 0.008);
		}
		mesh(g, new T.PlaneGeometry(w, h), picture, 0, 0, 0.019);
	}
	function light(scene: T.Scene, size: number) {
		const key = new T.DirectionalLight(0xffe7c7, 2.3);
		key.position.set(-3, 4.5, 3.2);
		key.castShadow = true;
		key.shadow.mapSize.set(1024, 1024);
		key.shadow.normalBias = 0.002 * size;
		Object.assign(key.shadow.camera, {
			left: -size,
			right: size,
			top: size,
			bottom: -size,
			near: 0.05,
			far: 35,
		});
		key.shadow.camera.updateProjectionMatrix();
		const rim = new T.DirectionalLight(0xffedcc, 1.15);
		rim.position.set(3, 3, -4);
		scene.add(new T.HemisphereLight(0xfff8ee, 0x96817b, 1.68), key, rim);
		return key;
	}
	return {
		honey,
		oak,
		dark,
		brass,
		glass,
		mesh,
		box,
		orb,
		disc,
		hoop,
		rod,
		frame,
		light,
		dispose() {
			for (const m of made) m.dispose();
			for (const m of finishes) {
				if ("map" in m && m.map instanceof T.Texture) m.map.dispose();
				m.dispose();
			}
			woods.dispose();
			stone.dispose();
		},
	};
}
export type Craft = ReturnType<typeof workshop>;
