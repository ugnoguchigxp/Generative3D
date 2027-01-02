import { expect, test } from "bun:test";
import { NodeIO } from "@gltf-transform/core";
import { EXTTextureWebP } from "@gltf-transform/extensions";
import sharp from "sharp";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { palette } from "../src/algorithms/solar/paint";
import { body } from "../src/algorithms/solar";
import {
	bodies,
	direction,
	isLand,
	names,
	point,
	rad,
	wrap,
} from "../src/algorithms/solar/bodies";
import { sunlight, uncovered } from "../src/algorithms/solar/light";
import { length, scale, type V } from "../src/algorithms/vector";
import { skyDiscs } from "../src/parts/solar/discs";
import * as models from "../film/solar/model";
import { drawBody, solarTextures } from "../src/parts/solar/three";
import {
	fromSpace,
	longitude,
	shot,
	stage,
	viewAt,
	validateShot,
} from "../film/solar";
import { observed, records } from "../film/solar/observations";
import { orbits } from "../film/solar/orbits";
import { discLight, passage } from "../film/solar/eclipse";
import { coast } from "../scripts/film/solar/atlas";
import { file, issues } from "../scripts/film/solar/file";

test("地図は日付変更線でつながり、海・陸・湖・島を区別する", async () => {
	const map = await coast();
	expect([map.width, map.pixels.length]).toEqual([8192, 8192 * 4096]);
	for (const [x, y] of [
		[139.69, 35.69],
		[135.5, 34.69],
		[-0.12, 51.51],
		[151.2, -33.87],
		[2.35, 48.86],
		[136.8, -31.2],
		[0, -90],
		[-155.5, 19.6],
		[141.35, 43.06],
		[179.96, 67],
	] as const)
		expect(isLand(map, x, y), String(x)).toBe(true);
	for (const [x, y] of [
		[134, 40],
		[-155, 0],
		[0, 0],
		[-87, 44],
		[51, 42],
		[0, 90],
	] as const)
		expect(isLand(map, x, y), String(x)).toBe(false);
	for (const y of [0, 67, -85])
		expect(isLand(map, 180, y)).toBe(isLand(map, -180, y));
});

test("200 KB 以下の地球に地表を内蔵し、元の配色と海・陸・島・湖を保つ", async () => {
	const bytes = await Bun.file("models/solar/earth.glb").bytes();
	expect(bytes.length).toBeLessThanOrEqual(200_000);
	const doc = await new NodeIO()
		.registerExtensions([EXTTextureWebP])
		.readBinary(bytes);
	const root = doc.getRoot();
	const map = root.listTextures()[0]!;
	expect(root.listTextures()).toHaveLength(1);
	expect(map.getMimeType()).toBe("image/webp");
	const {
		data,
		info: { width, height, channels },
	} = await sharp(map.getImage()!).raw().toBuffer({ resolveWithObject: true });
	expect([width, height, channels]).toEqual([3072, 1536, 3]);
	const at = (u: number, v: number) =>
		3 *
		(Math.min(height - 1, Math.floor(v * height)) * width +
			Math.min(width - 1, Math.floor(u * width)));
	const sea = (lon: number, lat: number) => {
		const i = at((lon + 180) / 360, (lat + 90) / 180);
		return data[i + 2]! - data[i]! > 30;
	};
	for (const [lon, lat] of [
		[139.69, 35.69],
		[141.35, 43.06],
		[-155.5, 19.6],
		[47, -19],
		[179.96, 67],
		[-179.96, 67],
		[0, -90],
	] as const)
		expect(sea(lon, lat), String(lon)).toBe(false);
	for (const [lon, lat] of [
		[134, 40],
		[-155, 0],
		[-87, 44],
		[51, 42],
		[0, 90],
	] as const)
		expect(sea(lon, lat), String(lon)).toBe(true);
	// Sample the shared palette and coast independently on a grid twice as
	// fine as the exported globe in both dimensions, including the seam.
	const coastMap = await coast(),
		paint = palette("earth", 7);
	let total = 0,
		samples = 0;
	for (let y = 0; y <= 128; y++)
		for (let x = 0; x <= 256; x++) {
			const u = x / 256,
				v = y / 128,
				lon = u * 360 - 180,
				lat = v * 180 - 90;
			const rgb = paint(lon, lat, isLand(coastMap, lon, lat));
			const i = at(u, v);
			for (let c = 0; c < 3; c++) {
				const s = data[i + c]! / 255;
				const linear = s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
				total += Math.abs(linear * 255 - Math.round(rgb[c]! * 255));
				samples++;
			}
		}
	expect(samples).toBe(99459);
	expect(total / samples).toBeLessThan(2.5);
});

test("軸、赤道半径、極半径と土星の環。書き出し後の形の取り違えも検出する", async () => {
	expect(names).toHaveLength(14);
	expect(point(0, 0)).toEqual([0, 0, 1]);
	expect(point(90, 0)[0]).toBe(1);
	const a = body({ name: "saturn", detail: 0, radius: 2 }, 8);
	expect(a.ring).toBeDefined();
	expect(Math.max(...a.ground.position)).toBe(2);
	expect(a.ground.position[1]).toBeCloseTo(-2 * bodies.saturn.polar, 6);
	expect(Math.max(...a.ring!.position)).toBeCloseTo(2 * 2.27, 6);
	const bytes = await file(a);
	expect(await issues(a, bytes)).toEqual([]);
	expect(await issues({ ...a, seed: 9 }, bytes)).toContain(
		"wrong body or axes",
	);
	expect(() => body({ name: "mars", radius: 0 })).toThrow();
	expect(() => body({ name: "earth", polar: 1.5 })).toThrow();
	expect(() => body({ name: "moon" }, 0.1)).toThrow();
});

test("分割したGLBを通常のビューアと模型室で開いても外寸・全三角形・表面色を保つ", async () => {
	const textures = solarTextures(new T.Texture());
	for (const name of ["moon", "jupiter", "saturn"] as const) {
		const bytes = await Bun.file("models/solar/" + name + ".glb").arrayBuffer();
		const { scene } = await new GLTFLoader().parseAsync(bytes, "");
		const size = new T.Box3().setFromObject(scene).getSize(new T.Vector3());
		const span = name === "saturn" ? 4.54 : 2;
		expect(size.x).toBeCloseTo(span, 6);
		expect(size.z).toBeCloseTo(span, 6);
		expect(size.y).toBeCloseTo(bodies[name].polar * 2, 6);
		const drawn = drawBody(name, textures, 7, 1, scene),
			original = body({ name });
		for (const [id, surface] of [
			["surface", original.ground],
			["rings", original.ring],
		] as const) {
			if (!surface) continue;
			const layer = drawn.object.getObjectByName(
				id,
			) as T.Mesh<T.BufferGeometry>;
			expect(layer.isMesh).toBe(true);
			const shape = layer.geometry;
			expect(shape.index!.count).toBe(surface.index.length);
			// Match vertices by their unique UV, independently of exporter order.
			const key = (u: number, v: number) =>
				Math.round(u * 65535) * 65536 + Math.round(v * 65535);
			const uv = surface.uv!,
				ids = new Map<number, number>();
			for (let i = 0; i < uv.length; i += 2)
				ids.set(key(uv[i]!, uv[i + 1]!), i / 2);
			const st = shape.getAttribute("uv"),
				ink = shape.getAttribute("color");
			const p = shape.getAttribute("position"),
				n = shape.getAttribute("normal");
			let error = 0,
				colour = 0;
			for (let j = 0; j < st.count; j++) {
				const i = ids.get(key(st.getX(j), st.getY(j)))!;
				for (let k = 0; k < 3; k++)
					error = Math.max(
						error,
						Math.abs(p.getComponent(j, k) - surface.position[3 * i + k]!),
						Math.abs(n.getComponent(j, k) - surface.normal[3 * i + k]!),
					);
				for (let k = 0; k < 4; k++)
					colour = Math.max(
						colour,
						Math.abs(
							Math.round(ink.getComponent(j, k) * 255) -
								Math.round(surface.color[4 * i + k]! * 255),
						),
					);
			}
			expect(error).toBeLessThan(1e-6);
			expect(colour).toBe(0);
		}
		drawn.dispose();
	}
	textures.dispose();
});
test("撮影の正面、東、北、裏側と画面からの逆変換が一致する", () => {
	const textures = solarTextures(new T.Texture()),
		scene = stage(textures);
	// Only camera matrices are needed here. The room checks the WebGL render separately.
	const renderer = {
		getPixelRatio: () => 1,
		render() {},
	} as unknown as T.WebGLRenderer;
	const s = shot();
	s.north = 37;
	s.offsetX = 0.09;
	s.offsetY = -0.04;
	s.clouds = 0;
	for (const d of [80, 320, 960, 2000])
		for (const fov of [0, 36]) {
			s.diameter = d / 1080;
			s.fov = fov;
			for (const [lon, lat] of [
				[2.35, 48.86],
				[139.69, 35.69],
				[136.8, -31.2],
				[-165, 0],
				[179.99, 8],
				[0, 90],
				[33, -90],
			] as const) {
				s.lon = lon;
				s.lat = lat;
				scene.draw(renderer, s, 1920, 1080);
				const p = scene.at(lon, lat);
				expect(
					Math.hypot((p.x - 0.59) * 1920, (p.y - 0.46) * 1080),
				).toBeLessThan(1);
				expect(p.visible).toBe(true);
				expect(p.cloud).toBe(0);
				expect(scene.at(lon + 180, -lat).visible).toBe(false);
				const q = scene.locate(p.x, p.y)!;
				expect(q.lat).toBeCloseTo(lat, 6);
				if (Math.abs(lat) === 90) continue;
				expect(wrap(q.lon - lon)).toBeCloseTo(0, 6);
				const n = scene.at(lon, lat + 0.01),
					east = scene.at(lon + 0.01, lat);
				expect(
					Math.abs(
						Math.atan2(1920 * (n.x - p.x), 1080 * (p.y - n.y)) / rad - 37,
					),
				).toBeLessThan(0.1);
				expect(east.x).toBeGreaterThan(p.x);
			}
		}
	scene.dispose();
	textures.dispose();
});
test("探査機の座標を原点に寄せ、地表を引き続き追える。太平洋を越えても飛ばない", () => {
	const centre = new T.Vector3(4e9, 2e9, -7e9);
	const s = fromSpace(shot(), {
		centre,
		eye: centre.clone().add(new T.Vector3(40000, 0, 0)),
		up: new T.Vector3(0, 1, 0),
		attitude: new T.Quaternion(),
		sun: centre.clone().add(new T.Vector3(0, 0, 1e8)),
		fov: 42,
		aspect: 1.6,
	});
	expect(s.lon).toBeCloseTo(90);
	expect(s.north).toBeCloseTo(0);
	expect(s.sunLon).toBe(0);
	expect(longitude(140, -100, 0.5)).toBe(-160);
	expect(longitude(140, -100, 0.5, -1)).toBe(20);
	const a = { ...s, spin: 3, time: 2 };
	const before = viewAt(a);
	viewAt({ ...a, time: 19 });
	expect(viewAt(a)).toEqual(before);
	expect(viewAt({ ...a, seed: 19 })).toEqual(before);
	expect(before.lon).toBe(84);
	expect(viewAt({ ...a, track: true }).lon).toBe(90);
	expect(viewAt({ ...a, track: true }).light).toEqual(before.light);
});

test("本影・金環・半影・重複・扁平・環の透過を区別する", () => {
	const here: V = [0, 0, 0],
		sun = { at: [0, 0, 1000] as V, r: 10 };
	const caster = { at: [0, 0, 100] as V, r: 2 };
	expect(sunlight(here, sun, [caster])).toBe(0);
	expect(
		sunlight(here, sun, [
			{ ...caster, at: [0, 0, -50] },
			{ ...caster, at: [0, 0, 2000] },
		]),
	).toBe(1);
	expect(sunlight(here, sun, [{ ...caster, r: 0.5 }])).toBeCloseTo(0.75, 4);
	for (const x of [1.1, 1.5, 2, 2.5, 2.9]) {
		const b = { ...caster, at: [x, 0, 100] as V };
		const reference = sunlight(here, sun, [b, b], 32768);
		expect(Math.abs(sunlight(here, sun, [b]) - reference)).toBeLessThan(0.01);
	}
	const pole = { at: [0, 1.7, 100] as V, r: 2 };
	expect(sunlight(here, sun, [{ ...pole, polar: 0.7 }])).toBeGreaterThan(
		sunlight(here, sun, [pole]),
	);
	const ring = { at: [1.7, 10, 0] as V, r: 1, rings: true };
	expect(sunlight(here, { at: [0, 1000, 0], r: 1 }, [ring])).toBeCloseTo(
		0.1,
		5,
	);
	expect(uncovered(1, 1, 0)).toBe(0);
});
test("食の端は有限の太陽の接線で決まり、濃さや模式図の倍率に依存しない", () => {
	for (const event of ["lunar", "io"] as const) {
		const p = passage(event, 0);
		expect(p.coreMinutes!).toBeGreaterThan(0);
		expect(p.coreMinutes!).toBeLessThan(p.limbMinutes);
		expect(discLight(event, p.coreMinutes!)).toBe(0);
		expect(discLight(event, p.limbMinutes)).toBeCloseTo(1, 6);
		const mid = (p.coreMinutes! + p.limbMinutes) / 2;
		expect(discLight(event, mid)).toBeGreaterThan(0.4);
		expect(discLight(event, mid)).toBeLessThan(0.6);
		const s = { ...shot(p.target), event, minutes: mid };
		expect(viewAt(s).eclipse!.at).toEqual(
			viewAt({ ...s, shadow: 0, displayScale: 40 }).eclipse!.at,
		);
	}
	expect(passage("solar", 0).umbra).toBeLessThan(0);
	expect(passage("transit", 0).visible).toBe(0);
	const real = orbits("jupiter", 8, 0, 0),
		big = orbits("jupiter", 8, 1, 1);
	expect(big.map((x) => x.physicalKm)).toEqual(real.map((x) => x.physicalKm));
	expect(length(real[1]!.physicalKm)).toBeCloseTo(bodies.io.distance, 6);
});
test("月からの地球と地球からのイオ。補間に使わない全中間時刻で JPL の表と照合する", () => {
	for (const name of ["earth", "io"] as const) {
		const { table, from, step, until } = records[name];
		expect(table.length).toBe((until - from) / step + 1);
		for (let i = 1; i < table.length; i += 2) {
			const m = observed(name, from + i * step),
				row = table[i]!;
			const actual = [
				m.lon,
				m.lat,
				m.sunLon,
				m.sunLat,
				m.north,
				m.arcsec,
				m.lightMinutes,
				m.phase,
			];
			actual.forEach((x, j) =>
				expect(Math.abs(wrap(x - row[j]!))).toBeLessThan(
					j === 5 ? 0.003 : j === 6 ? 1e-7 : 0.00012,
				),
			);
			if (m.eclipse)
				expect(
					Math.hypot(...m.eclipse.at.map((v, j) => v - row[9 + j]!)),
				).toBeLessThan(0.03);
		}
		expect(() => observed(name, until + 1)).toThrow();
	}
	const m = observed("io", 945);
	expect(m.code).toBe(3);
	expect(m.hidden).toBe(false);
	expect(m.emittedUT).toBeCloseTo(909.70557, 4);
	const shadow = m.eclipse!;
	const sun = {
		at: scale(direction(m.sunLon, m.sunLat), shadow.sunDistance),
		r: bodies.sun.km,
	};
	expect(sunlight([0, 0, 0], sun, [shadow])).toBeCloseTo(0.54, 2);
	expect(observed("io", 950).code).toBe(4);
	expect(observed("io", 1020).hidden).toBe(true);
	expect(observed("io", 1090).code).toBe(2);
	const s = { ...shot("earth"), observation: true };
	expect(() => validateShot({ ...s, lon: 1 })).toThrow("lon");
	expect(() => validateShot({ ...s, body: "mars" })).toThrow();
	expect(() => validateShot({ ...s, shadow: 0.2 })).toThrow("shadow");
	expect(() => validateShot({ ...s, clouds: NaN })).toThrow("clouds");
});

test("作品で使う13天体はそれぞれの完成GLBを開き、共通の光と影を受ける", async () => {
	const loaders = {
		sun: models.loadSun,
		mercury: models.loadMercury,
		venus: models.loadVenus,
		moon: models.loadMoon,
		mars: models.loadMars,
		jupiter: models.loadJupiter,
		saturn: models.loadSaturn,
		uranus: models.loadUranus,
		neptune: models.loadNeptune,
		io: models.loadIo,
		europa: models.loadEuropa,
		ganymede: models.loadGanymede,
		callisto: models.loadCallisto,
	};
	const scene = new T.Scene();
	for (const name of names) {
		if (name === "earth") continue;
		const model = await loaders[name]({ fill: 0.19, ringShade: 0.42 });
		expect(model.state.body).toBe(name);
		expect(model.state.fill).toBe(0.19);
		const surface = model.object.getObjectByName("surface") as T.Mesh<
			T.BufferGeometry,
			T.ShaderMaterial
		>;
		const geometry = surface.geometry;
		const original = body({ name }).ground;
		expect(geometry.index!.count).toBe(original.index.length);
		const box = new T.Box3().setFromBufferAttribute(
			geometry.getAttribute("position") as T.BufferAttribute,
		);
		expect(box.max.y).toBeCloseTo(bodies[name].polar, 6);
		expect(box.max.x).toBeCloseTo(1, 6);
		expect(!!model.object.getObjectByName("rings")).toBe(name === "saturn");
		scene.add(model.object);
		model.object.rotation.y = Math.PI / 2;
		model.object.updateMatrixWorld();
		model.sun.set(1, 0, 0);
		const camera = new T.OrthographicCamera(-1, 1, 1, -1);
		surface.onBeforeRender(
			{} as T.WebGLRenderer,
			scene,
			camera,
			geometry,
			surface.material,
			model.object,
		);
		const { uniforms } = surface.material;
		expect(uniforms.lightDir!.value.z).toBeCloseTo(1, 6);
		expect(uniforms.ringShade!.value).toBe(0.42);
		model.dispose();
		expect(scene.children.length).toBe(0);
	}
});

test("遠景の太陽と月の模様は共通モデルと同じ経緯度の表面色を使う", () => {
	const side = 9,
		pixels = skyDiscs(side);
	for (const [column, name] of (["sun", "moon"] as const).entries()) {
		const colour = palette(name, 7);
		for (const [x, y] of [
			[4, 4],
			[1, 4],
			[5, 6],
		] as const) {
			const i = (2 * y * side + column * side + x) * 4;
			const east = (2 * x + 1) / side - 1,
				north = (2 * y + 1) / side - 1;
			const z = Math.sqrt(1 - east * east - north * north);
			const rgb = colour(Math.atan2(east, z) / rad, Math.asin(north) / rad);
			expect(pixels.slice(i, i + 4)).toEqual(new Float32Array([...rgb, z]));
		}
	}
});
