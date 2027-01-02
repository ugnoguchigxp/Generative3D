import {
	Box3,
	BoxGeometry,
	DataTexture,
	DoubleSide,
	Group,
	LinearFilter,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	PlaneGeometry,
	Texture,
} from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { dinosaur } from "../../film/iguanodon/animal";
import { skyDiscs } from "../../src/parts/solar/discs";
import { createSceneTrains, disposeTrain } from "../../src/parts/trains/three";
import type { PropDrawn } from "../../src/player";
import { paints, type Paint } from "../../src/algorithms/car";
import {
	carMaterials,
	disposeCarMaterials,
	sceneCar,
} from "../../src/parts/cars/three";
import {
	animalOf,
	carOf,
	equipmentOf,
	globeOf,
	instrumentOf,
	solarRow,
	trainOf,
} from "./exhibit-plans";

type Values = Readonly<Record<string, unknown>>;

function display(object: Group, lies: number, dispose: () => void): PropDrawn {
	object.matrixAutoUpdate = false;
	return { object, lies, floats: lies, grips: {}, bulks: () => [], dispose };
}

const globes = {
	sun: new URL("../../models/solar/sun.glb", import.meta.url),
	mercury: new URL("../../models/solar/mercury.glb", import.meta.url),
	venus: new URL("../../models/solar/venus.glb", import.meta.url),
	earth: new URL("../../models/solar/earth.glb", import.meta.url),
	mars: new URL("../../models/solar/mars.glb", import.meta.url),
	jupiter: new URL("../../models/solar/jupiter.glb", import.meta.url),
	saturn: new URL("../../models/solar/saturn.glb", import.meta.url),
	uranus: new URL("../../models/solar/uranus.glb", import.meta.url),
	neptune: new URL("../../models/solar/neptune.glb", import.meta.url),
	moon: new URL("../../models/solar/moon.glb", import.meta.url),
	io: new URL("../../models/solar/io.glb", import.meta.url),
	europa: new URL("../../models/solar/europa.glb", import.meta.url),
	ganymede: new URL("../../models/solar/ganymede.glb", import.meta.url),
	callisto: new URL("../../models/solar/callisto.glb", import.meta.url),
};

function planets(
	which: readonly (readonly [keyof typeof globes, number, number])[],
) {
	return libraryModels(
		which.map(([name, across, radius]) => ({
			url: globes[name],
			place(model: Group) {
				model.position.set(across, 0.5, 0);
				model.scale.setScalar(radius);
				if (name === "saturn") model.rotation.set(0.25, 0, -0.22);
			},
		})),
	);
}

/** The same orthographic Moon albedo as the sky, lit at an eighth of its orbit per disc. */
function phases() {
	const side = 64,
		count = 8,
		width = side * count;
	const sky = skyDiscs(side);
	const pixels = new Uint8Array(width * side * 4);
	for (let phase = 0; phase < count; phase++) {
		const angle = (Math.PI * 2 * phase) / count;
		for (let y = 0; y < side; y++) {
			for (let x = 0; x < side; x++) {
				const source = (y * 2 * side + side + x) * 4;
				const front = sky[source + 3]!;
				if (!front) continue;
				const right = (2 * x + 1) / side - 1;
				const light = Math.max(
					0,
					right * Math.sin(angle) - front * Math.cos(angle),
				);
				const target = (y * width + phase * side + x) * 4;
				for (let channel = 0; channel < 3; channel++)
					pixels[target + channel] = Math.round(
						255 * Math.min(1, sky[source + channel]! * (0.035 + 2 * light)),
					);
				pixels[target + 3] = 255;
			}
		}
	}
	const texture = new DataTexture(pixels, width, side);
	texture.minFilter = texture.magFilter = LinearFilter;
	texture.needsUpdate = true;
	const board = new Mesh(
		new BoxGeometry(3.64, 0.66, 0.08),
		new MeshBasicMaterial({ color: 0x161d29 }),
	);
	const face = new Mesh(
		new PlaneGeometry(3.44, 0.43),
		new MeshBasicMaterial({
			map: texture,
			transparent: true,
			side: DoubleSide,
		}),
	);
	const foot = new Mesh(
		new BoxGeometry(0.6, 0.84, 0.22),
		new MeshStandardMaterial({ color: 0x504945 }),
	);
	board.position.y = face.position.y = 0.42 + 0.33;
	face.position.z = 0.041;
	// The reverse is readable from the other side of a stage as well.
	const reverse = face.clone();
	reverse.position.z = -face.position.z;
	reverse.rotation.y = Math.PI;
	foot.position.y = 0.09;
	const object = new Group();
	object.add(board, face, reverse, foot);
	return display(object, 0.33, () => {
		texture.dispose();
		for (const mesh of [board, face, foot]) {
			mesh.geometry.dispose();
			mesh.material.dispose();
		}
	});
}

function releaseModel(root: Group) {
	root.traverse((node) => {
		if (!(node instanceof Mesh)) return;
		node.geometry.dispose();
		for (const material of Array.isArray(node.material)
			? node.material
			: [node.material]) {
			for (const value of Object.values(material))
				if (value instanceof Texture) value.dispose();
			material.dispose();
		}
	});
}

function dinosaurModel() {
	const object = new Group();
	const model = new Group();
	dinosaur(model, "living").walk(0, false);
	model.position.x = 0.1;
	model.scale.setScalar(0.25);
	object.add(model);
	return display(object, 0, () => releaseModel(model));
}

function trainModel(values?: Values) {
	const trains = createSceneTrains(trainOf(values));
	const model = trains.formation(1);
	model.scale.setScalar(0.1);
	model.rotation.y = Math.PI / 2;
	const object = new Group();
	object.add(model);
	return display(object, 0, () => {
		disposeTrain(model);
		trains.dispose();
	});
}

function libraryModels(
	files: readonly { url: URL; place?: (scene: Group) => void }[],
) {
	const object = new Group();
	let closed = false;
	const ready = Promise.all(
		files.map(async ({ url, place }) => {
			const answer = await fetch(url);
			if (!answer.ok) throw new Error(`${url.pathname}: ${answer.status}`);
			const { scene } = await new GLTFLoader()
				.setMeshoptDecoder(MeshoptDecoder)
				.parseAsync(await answer.arrayBuffer(), "");
			if (closed) return releaseModel(scene);
			scene.traverse((node) => {
				if (!(node instanceof Mesh)) return;
				node.castShadow = node.receiveShadow = true;
			});
			place?.(scene);
			object.add(scene);
		}),
	).then(() => {});
	return {
		...display(object, 0, () => {
			closed = true;
			releaseModel(object);
			object.clear();
		}),
		ready,
	};
}

function carModel(values?: Values) {
	const paint: Paint = paints.find((name) => name === values?.paint) ?? "white";
	const materials = carMaterials(paint);
	const car = sceneCar(carOf(values), materials, { paint });
	const object = new Group();
	object.add(car.group);
	return display(object, 0, () => {
		car.dispose();
		disposeCarMaterials(materials);
	});
}

/** Each is put with its middle where the prop is, and its front to those who watch. */
const instruments = {
	guitar: new URL("../../models/commons/guitar.glb", import.meta.url),
	violin: new URL("../../models/commons/violin.glb", import.meta.url),
	flute: new URL("../../models/commons/flute.glb", import.meta.url),
	trumpet: new URL("../../models/commons/trumpet.glb", import.meta.url),
	drum: new URL("../../models/commons/drum.glb", import.meta.url),
	taiko: new URL("../../models/commons/taiko.glb", import.meta.url),
};
const animals = {
	cow: new URL("../../models/commons/cow.glb", import.meta.url),
	pig: new URL("../../models/commons/pig.glb", import.meta.url),
	snake: new URL("../../models/commons/snake.glb", import.meta.url),
};
const equipment = {
	"vending-machine": new URL("../../models/town/vending.glb", import.meta.url),
	postbox: new URL("../../models/steamtown/postbox.glb", import.meta.url),
	"fire-extinguisher": new URL(
		"../../models/ringtown/extinguisher.glb",
		import.meta.url,
	),
	stretcher: new URL("../../models/ringtown/stretcher.glb", import.meta.url),
};
const middled = (url: URL) =>
	libraryModels([
		{
			url,
			place(model) {
				model.updateMatrixWorld(true);
				const { min, max } = new Box3().setFromObject(model);
				model.position.x -= (min.x + max.x) / 2;
				model.position.z -= (min.z + max.z) / 2;
			},
		},
	]);

export const exhibitMakers = {
	car: carModel,
	instrument: (values?: Values) => middled(instruments[instrumentOf(values)]),
	"farm-animal": (values?: Values) => middled(animals[animalOf(values)]),
	"public-equipment": (values?: Values) =>
		middled(equipment[equipmentOf(values)]),
	"solar-system": () => planets(solarRow),
	"celestial-globe": (values?: Values) => {
		const name = globeOf(values);
		return planets([[name, 0, name === "saturn" ? 0.46 : 0.49]]);
	},
	"moon-phases": phases,
	"dinosaur-model": dinosaurModel,
	"train-model": trainModel,
	"grand-piano": () =>
		libraryModels([
			{
				url: new URL("../../models/commons/piano.glb", import.meta.url),
				place: (scene) => {
					scene.position.z = -0.28;
				},
			},
		]),
};
