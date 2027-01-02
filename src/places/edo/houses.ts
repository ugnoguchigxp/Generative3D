import {
	Color,
	DirectionalLight,
	FogExp2,
	HemisphereLight,
	Mesh,
	MeshLambertMaterial,
	PointLight,
	Scene,
} from "three";
import { japaneseHouse } from "../../algorithms/japanese-house";
import type { HomeValues } from "../../algorithms/japanese-house/plan";
import { builtGeometry } from "../../parts/grounds/shape";
import { edoSky } from "./scene";
import { approach, placeGarden, type houseModels } from "./precinct";
import {
	boardEdges,
	houseFinish,
	landscapePainting,
	rootShade,
} from "./interior";

export function houseScene(
	values: Partial<HomeValues>,
	seed: number,
	assets: Awaited<ReturnType<typeof houseModels>>,
) {
	const { house, grounds, site, panels, views } = japaneseHouse(values, seed);
	const { p } = site;
	const { models, statue, garden } = assets;
	if (site.path) approach(grounds, site.path, seed, p.temple);
	const scene = new Scene(),
		sky = edoSky(138);
	const sun = new DirectionalLight(0xffe0ad, 3.81),
		ambient = new HemisphereLight(0xc4daff, 0xd6b695, 1.38);
	const fog = new FogExp2(
		0xdbcbb5,
		p.temple || p.office || p.headman || p.port ? 0.011 : 0.021,
	);
	scene.fog = fog;
	scene.background = new Color(0xe0d2bd);
	const scroll = landscapePainting(p);
	const evening = { value: 0 },
		opened = { value: 1 };
	const roots = rootShade(site.bushes);
	const mat = houseFinish(p, scroll, roots, evening, opened);
	const disposeGarden = placeGarden(scene, site, garden, mat, evening);
	if (site.statue) {
		const image = statue.clone();
		image.position.set(...site.statue);
		scene.add(image);
	}
	const meshes = [house, grounds, ...panels.map((it) => it.mesh)].map(
		(shape) => {
			const g = builtGeometry([{ x: 0, y: 0, z: 0, turn: 0, shape }]);
			boardEdges(g);
			const mesh = new Mesh(g, mat);
			mesh.castShadow = mesh.receiveShadow = true;
			scene.add(mesh);
			return mesh;
		},
	);
	const paint = new MeshLambertMaterial({ vertexColors: true });
	const lamp = paint.clone();
	lamp.emissive.set(0x7a3815);
	for (const { name, at } of site.items) {
		const mesh = new Mesh(
			models[name].near,
			name === "edo-lantern" ? lamp : paint,
		);
		mesh.position.set(...at);
		mesh.receiveShadow = mesh.castShadow = true;
		scene.add(mesh);
	}
	sun.castShadow = true;
	sun.shadow.mapSize.set(3072, 3072);
	sun.shadow.normalBias = 0.007;
	sun.shadow.bias = -0.000083;
	sun.shadow.radius = 3.21;
	sun.target.position.set(0, 0, -p.d / 2);
	const span = p.office
		? 21
		: p.temple
			? 18
			: p.tea
				? 5
				: p.headman
					? 19
					: p.port
						? 16
						: 12;
	Object.assign(sun.shadow.camera, {
		left: -span,
		right: span,
		bottom: -span,
		top: span,
		near: 0.1,
		far: 75,
	});
	sun.shadow.camera.updateProjectionMatrix();
	const interior = new PointLight(0xffc987, 4, 8, 1.65);
	interior.position.set(0, 2.18, -p.f / 2);
	const window = new PointLight(0xffeac9, 4, 7, 1.6);
	window.position.set(-0.23, 2.24, -p.d + 0.52);
	const fire = new PointLight(0xff7331, p.farm ? 0.92 : 0, 1.88, 1.6);
	fire.position.set(p.fireX, p.y + 0.229, -p.f / 2);
	if (p.temple) {
		interior.position.set(-p.w + 0.62, p.y + 1.711, -p.f * 0.51);
		window.position.set(-1.27, p.y + 3.12, -p.f - 1.14);
		window.color.set(0xffedd0);
		fire.position.set(0.565, p.y + 1.61, -p.f - 0.567);
		fire.intensity = 0.394;
	} else if (p.office) {
		interior.position.set(p.door - 0.41, p.y + 1.613, -0.516);
		window.position.set(-0.45, 2.07, -0.805);
		const reflected = new PointLight(0xffe7c1, 3.51, 9.3, 1.38);
		reflected.position.set(0.4, 1.761, 2.37 * p.u);
		scene.add(reflected);
	} else if (p.tea) {
		interior.position.set(p.w - 0.406, p.y + 1.299, -p.u + 0.484);
		window.position.set(p.door, p.y + 0.826, -0.219);
		fire.position.set(p.fireX, p.y + 0.053, -p.u + 0.32);
		fire.intensity = 0.121;
	} else if (p.audience) {
		interior.position.set(-1.65, 2.85, -p.f / 2);
		window.position.set(-1.548, 2.898, -p.d + 1.69);
		const high = new PointLight(0xffe8bc, 6.51, 8.8, 1.72);
		high.position.set(1.53, 2.88, -p.f - 1.049);
		scene.add(high);
	}
	if (p.headman) {
		const reception = new PointLight(0xffdb9f, 6.52, 9, 1.65);
		reception.position.set(p.guest + 0.32, 2.57, -p.d + 2.21);
		interior.position.x = p.guest + 1.69;
		scene.add(reception);
	}
	if (p.warrior || p.merchant || p.farm) {
		window.position.set(p.exit, p.y + 1.47, -p.d + 0.272);
		if (!p.headman)
			interior.position.set(
				p.merchant ? -0.17 : p.w * 0.47,
				p.y + 1.67,
				-p.f * 0.29,
			);
	}
	scene.add(sky, sun, sun.target, ambient, interior, window, fire);
	function light(dusk: boolean) {
		evening.value = Number(dusk);
		if (p.temple || p.office) sun.position.set(-16, dusk ? 6 : 16, 23);
		else if (p.tea || p.audience)
			sun.position.set(p.tea ? 22 : -13, dusk ? 6 : p.tea ? 11 : 16, 14);
		else if (p.headman || p.port) sun.position.set(-15, dusk ? 8 : 18, 17);
		else sun.position.set(-10, dusk ? 9 : 16, -p.d / 2 - 23);
		sun.color.set(dusk ? 0xff9c56 : 0xffe5c4);
		sun.intensity = dusk ? 3.82 : 5.38;
		sky.visible = !dusk;
		fog.color.set(dusk ? 0xc78164 : 0xdbcbb5);
		scene.background = fog.color;
		ambient.intensity = dusk ? 0.53 : p.headman || p.port ? 1.08 : 1.18;
		interior.intensity = p.tea
			? dusk
				? 0.518
				: 0.83
			: p.audience
				? 8.512
				: dusk
					? 7.52
					: 3.94;
		if (p.temple || p.office) {
			ambient.intensity = dusk ? 0.414 : p.temple ? 0.91 : 1.119;
			interior.intensity = p.temple ? (dusk ? 2.12 : 6.11) : 6.96;
		}
		if (p.tea) ambient.intensity = dusk ? 0.359 : 0.864;
		lamp.emissive.set(dusk ? 0xff832e : 0x7a3815);
	}
	function slide(amount: number) {
		opened.value = amount;
		panels.forEach(({ travel }, i) => {
			meshes[i + 2]!.position.x = amount * travel;
		});
		window.intensity = p.temple
			? 5.79 + amount * 1.23
			: p.office
				? 7.76
				: p.tea
					? 0.45 + amount * 0.694
					: p.audience
						? 9.31
						: 1.66 + amount * 3.97;
	}
	slide(1);
	light(false);
	return {
		site,
		views,
		scene,
		slide,
		light,
		dispose() {
			for (const mesh of meshes) mesh.geometry.dispose();
			disposeGarden();
			sun.shadow.dispose();
			sky.geometry.dispose();
			sky.material.dispose();
			mat.dispose();
			paint.dispose();
			lamp.dispose();
			scroll.dispose();
			roots.dispose();
		},
	};
}
