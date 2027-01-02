/** A shot is independent of the frame before it. Distances on the film are in
 * equatorial radii; time for the demonstration is in seconds, for records in UT minutes. */
import * as T from "three";
import {
	bodies,
	direction,
	point,
	rad,
	wrap,
	type Name,
} from "../../src/algorithms/solar/bodies";
import { counted, seeded, within } from "../../src/algorithms/limits";
import { drawBody, solarTextures } from "../../src/parts/solar/three";
import { eclipses, passage, type EventName } from "./eclipse";
import { observed } from "./observations";

export const limits = {
	lon: [-180, 180],
	lat: [-90, 90],
	north: [-180, 180],
	diameter: [0.000001, 6],
	offsetX: [-2, 2],
	offsetY: [-2, 2],
	fov: [0, 82],
	sunLon: [-180, 180],
	sunLat: [-90, 90],
	exposure: [0, 3],
	fill: [0, 1],
	soft: [0.001, 0.55],
	shadow: [0, 1],
	clouds: [0, 1],
	cloudOpacity: [0, 1],
	cloudShadow: [0, 1],
	wind: [-5, 5],
	cloudHeight: [0, 0.08],
	air: [0, 1],
	height: [0.001, 0.032],
	seaIce: [0, 1],
	shine: [0, 1],
	lights: [0, 1],
	grid: [0, 1],
	ringShade: [0, 1],
	opacity: [0, 1],
	contrast: [0.6, 1.6],
	relief: [0, 1.6],
	spin: [-45, 45],
	time: [-86400, 86400],
	minutes: [-300, 300],
	guide: [0, 1],
	lightProgress: [0, 1],
	guideFill: [0, 1],
	displayScale: [1, 50],
} as const;
export type Shot = Record<keyof typeof limits, number> & {
	body: Name;
	seed: number;
	detail: 0 | 1 | 2;
	track: boolean;
	data: "auto" | "model" | "glb";
	event: EventName | "none";
	observation: boolean;
	minuteUT: number;
	version: 1;
};
export function shot(body: Name = "earth"): Shot {
	const gas = body === "saturn",
		earth = body === "earth";
	return {
		version: 1,
		body,
		seed: 7,
		detail: 1,
		data: "auto",
		event: "none",
		observation: false,
		minuteUT: 0,
		lon: earth ? 24 : 0,
		lat: earth ? 22 : gas ? 20 : 8,
		north: gas ? -24 : 0,
		diameter: gas ? 0.4 : 0.78,
		offsetX: 0,
		offsetY: 0,
		fov: 0,
		sunLon: earth ? -12 : -36,
		sunLat: gas ? 29 : 14,
		exposure: 1.13,
		fill: 0.034,
		soft: 0.055,
		shadow: 1,
		clouds: earth ? 0.36 : 0,
		cloudOpacity: 0.89,
		cloudShadow: 0.54,
		wind: 0.44,
		cloudHeight: 0.014,
		air: bodies[body].air,
		height: body === "sun" ? 0.028 : 0.008,
		seaIce: earth ? 0.66 : 0,
		shine: earth ? 0.25 : 0,
		lights: 0,
		grid: 0,
		ringShade: 1,
		opacity: 1,
		contrast: 1,
		relief: 1,
		spin: 3,
		time: 0,
		minutes: 0,
		guide: 0,
		guideFill: 0,
		lightProgress: 0.5,
		displayScale: 1,
		track: false,
	};
}
export function validateShot(s: Shot) {
	if (!s || s.version !== 1 || !Object.hasOwn(bodies, s.body))
		throw Error("天体名または版が異なります");
	for (const [key, range] of Object.entries(limits))
		within(key, s[key as keyof typeof limits], range[0], range[1]);
	seeded(s.seed);
	counted("detail", s.detail, 0, 2);
	if (
		typeof s.track !== "boolean" ||
		typeof s.observation !== "boolean" ||
		!["auto", "model", "glb"].includes(s.data)
	)
		throw Error("モードを確認してください");
	if (
		s.event !== "none" &&
		(!Object.hasOwn(eclipses, s.event) || s.body !== eclipses[s.event][0])
	)
		throw Error("影を受ける天体が違います");
	if (s.observation) {
		if ((s.body !== "earth" && s.body !== "io") || s.event !== "none")
			throw Error("対象の観測記録がありません");
		observed(s.body, s.minuteUT);
		for (const key of [
			"lon",
			"lat",
			"north",
			"sunLon",
			"sunLat",
			"soft",
			"spin",
			"shadow",
			"fov",
		] as const)
			if (s[key] !== shot(s.body)[key])
				throw Error("観測時には変更できません " + key);
	}
}
export function viewAt(s: Shot) {
	validateShot(s);
	const obs = s.observation
		? observed(s.body as "earth" | "io", s.minuteUT)
		: undefined;
	const lon = obs?.lon ?? wrap(s.lon - (s.track ? 0 : s.spin * s.time));
	const lat = obs?.lat ?? s.lat,
		north = obs?.north ?? s.north;
	const light = direction(
		obs?.sunLon ?? wrap(s.sunLon - s.spin * s.time),
		obs?.sunLat ?? s.sunLat,
	);
	const eclipse =
		s.event === "none" ? undefined : passage(s.event, s.minutes, light);
	return { lon, lat, north, light, obs, eclipse };
}
export async function loadSolar(
	url = new URL("../../src/parts/solar/assets/land.webp", import.meta.url).href,
) {
	const map = await new T.TextureLoader().loadAsync(url);
	return solarTextures(map);
}
type Camera = T.OrthographicCamera | T.PerspectiveCamera;
/** Orient north at a specified angle clockwise from the top. At the poles lon selects the meridian. */
export function frameCamera(
	camera: Camera,
	lon: number,
	lat: number,
	north: number,
	polar: number,
	distance: number,
) {
	const pos = new T.Vector3(...point(lon, lat, polar)).normalize();
	const east = new T.Vector3(...direction(lon + 90, 0));
	camera.position.copy(pos).multiplyScalar(distance);
	camera.up.crossVectors(pos, east).applyAxisAngle(pos, north * rad);
	camera.lookAt(0, 0, 0);
	camera.updateProjectionMatrix();
	camera.updateMatrixWorld();
}
/** A centred perspective view, in km. Subtract the origin before scaling
 * or sending anything to WebGL. The attitude already includes rotation. */
export function fromSpace(
	base: Shot,
	view: {
		eye: T.Vector3;
		up: T.Vector3;
		centre: T.Vector3;
		sun: T.Vector3;
		attitude: T.Quaternion;
		fov: number;
		aspect: number;
	},
): Shot {
	if (base.observation || !view.fov || !(view.aspect > 0))
		throw Error("透視投影の視点を指定してください");
	const inv = view.attitude.clone().normalize().invert();
	const eye = view.eye.clone().sub(view.centre).applyQuaternion(inv);
	const sun = view.sun.clone().sub(view.centre).applyQuaternion(inv);
	const { km, polar } = bodies[base.body];
	const dist = eye.length() / km;
	const up = view.up
		.clone()
		.applyQuaternion(inv)
		.projectOnPlane(eye)
		.normalize();
	if (dist <= 1 || !up.lengthSq() || !sun.lengthSq())
		throw Error("視点・上方向・光源を確認してください");
	const lon = Math.atan2(eye.x, eye.z) / rad;
	const lat =
		Math.atan2(eye.y / (polar * polar), Math.hypot(eye.x, eye.z)) / rad;
	const east = new T.Vector3(...direction(lon + 90, 0));
	const north =
		Math.atan2(-up.dot(east), up.dot(eye.clone().normalize().cross(east))) /
		rad;
	const diameter =
		1 /
		(Math.sqrt(dist * dist - 1) *
			Math.tan(view.fov * rad * 0.5) *
			Math.min(1, view.aspect));
	const result = {
		...base,
		lon,
		lat,
		north,
		diameter,
		fov: view.fov,
		spin: 0,
		sunLon: Math.atan2(sun.x, sun.z) / rad,
		sunLat: Math.atan2(sun.y, Math.hypot(sun.x, sun.z)) / rad,
	};
	validateShot(result);
	return result;
}
/** Interpolate a signed sweep, including extra full turns if requested. */
export function longitude(
	from: number,
	to: number,
	fraction: number,
	turns = 0,
) {
	seeded(turns);
	return wrap(from + (wrap(to - from) + 360 * turns) * fraction);
}
/** Shared between a framed shot and a globe in a larger scene. */
export function lighting(
	s: Shot,
	eye: T.Vector3,
	parallelView: boolean,
	lightDir: T.Vector3,
	e?: ReturnType<typeof observed>["eclipse"],
	hidden = false,
) {
	const km = bodies[s.body].km;
	return {
		eye,
		parallelView,
		lightDir,
		caster: e
			? new T.Vector4(...e.at, e.r).multiplyScalar(1 / km)
			: new T.Vector4(0, 0, 0, 0),
		solarAngle: e?.solarAngle ?? 0.00465,
		solarRange: e ? e.sunDistance / km : 1e6,
		airDepth: s.body === "sun" ? s.air : 0.165 * s.air,
		airHeight: s.height,
		thin: s.soft,
		exposure: s.exposure * (hidden ? 0 : 1),
		fillLight: s.fill,
		shadow: s.shadow,
		clouds: s.clouds,
		cloudOpacity: s.cloudOpacity,
		drift: s.wind * s.time * rad,
		cloudShadow: s.cloudShadow,
		cloudHeight: s.cloudHeight,
		seaIce: s.seaIce,
		shine: s.shine,
		lights: s.lights,
		clockTime: s.time,
		grid: s.grid,
		ringShade: s.ringShade,
		opacity: s.opacity,
		contrast: s.contrast,
		relief: s.relief,
	};
}
export function stage(textures: ReturnType<typeof solarTextures>) {
	const scene = new T.Scene(),
		flat = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100),
		lens = new T.PerspectiveCamera(30, 1, 0.01, 1000);
	let state: Shot | undefined,
		camera: Camera = flat,
		planet: ReturnType<typeof drawBody> | undefined,
		previous = "",
		polar = 1;
	function draw(
		renderer: T.WebGLRenderer,
		s: Shot,
		width: number,
		height: number,
		source?: T.Group,
	) {
		const view = viewAt(s);
		state = s;
		if (s.data === "glb" && !source) throw Error("GLB " + s.body);
		// Bound the projected sagitta of a segment to 0.15 px until the finest mesh.
		const pixels =
			Math.min(width, height) * s.diameter * renderer.getPixelRatio();
		const detail =
			s.data !== "auto" ? s.detail : pixels < 240 ? 0 : pixels < 960 ? 1 : 2;
		const key = [s.body, s.seed, detail, s.data].join("/");
		if (previous !== key) {
			planet?.dispose();
			planet = drawBody(
				s.body,
				textures,
				s.seed,
				detail,
				s.data === "glb" ? source : undefined,
			);
			scene.add(planet.object);
			previous = key;
		}
		polar = bodies[s.body].polar;
		const ratio = width / height,
			size = s.diameter * Math.min(1, ratio);
		const dist = s.fov
			? Math.hypot(1, 1 / (Math.tan(s.fov * rad * 0.5) * size))
			: 8;
		if (s.fov) {
			camera = lens;
			lens.fov = s.fov;
			lens.aspect = ratio;
			lens.near = Math.max(0.002, dist - 3);
			lens.far = dist + 4;
		} else {
			camera = flat;
			flat.right = ratio / size;
			flat.left = -flat.right;
			flat.top = 1 / size;
			flat.bottom = -flat.top;
		}
		camera.setViewOffset(
			width,
			height,
			-s.offsetX * width,
			-s.offsetY * height,
			width,
			height,
		);
		frameCamera(camera, view.lon, view.lat, view.north, polar, dist);
		const { obs } = view;
		const e = view.eclipse ?? obs?.eclipse;
		const eye = camera.position.clone();
		if (!s.fov) eye.normalize();
		planet!.object.visible = !obs?.hidden;
		planet!.update(
			lighting(
				s,
				eye,
				!s.fov,
				new T.Vector3(...view.light),
				e,
				obs?.code === 4,
			),
		);
		renderer.render(scene, camera);
		return view;
	}
	function at(lon: number, lat: number) {
		if (!state) throw Error("先に天体を描いてください");
		const view = viewAt(state);
		const v = new T.Vector3(...point(lon, lat, polar));
		const to =
			camera === flat
				? camera.position.clone()
				: camera.position.clone().sub(v);
		const normal = new T.Vector3(...direction(lon, lat));
		const visible = !view.obs?.hidden && to.dot(normal) >= 0;
		const day = normal.dot(new T.Vector3(...view.light)) > 0;
		v.project(camera);
		return {
			x: (1 + v.x) / 2,
			y: (1 - v.y) / 2,
			visible,
			day,
			cloud: planet!.cloudAt(normal),
		};
	}
	function locate(x: number, y: number) {
		const ray = new T.Raycaster();
		ray.setFromCamera(new T.Vector2(x * 2 - 1, 1 - 2 * y), camera);
		const { origin, direction: d } = ray.ray;
		origin.y /= polar;
		d.y /= polar;
		d.normalize();
		const hit = ray.ray.intersectSphere(
			new T.Sphere(new T.Vector3(), 1),
			new T.Vector3(),
		);
		if (!hit) return;
		return {
			lon: Math.atan2(hit.x, hit.z) / rad,
			lat: Math.atan2(hit.y / polar, Math.hypot(hit.x, hit.z)) / rad,
		};
	}
	return {
		draw,
		at,
		locate,
		dispose() {
			planet?.dispose();
		},
	};
}
