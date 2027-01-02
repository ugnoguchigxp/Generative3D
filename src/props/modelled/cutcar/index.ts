import {
	BufferAttribute,
	BufferGeometry,
	DoubleSide,
	Group,
	Mesh,
	MeshStandardMaterial,
} from "three";
import { solid, type Solid } from "../../../algorithms/solid";
import { mended, understood } from "../../../algorithms/values";
import type { PropDrawn } from "../../../player/drawn";
import { handling } from "..";
import { everSeen, playing, type Plays } from "../playing";
import { cover, mat, microphone, motor, pack, wire } from "./battery";
import { axle, body, type Finish } from "./body";
import { section } from "./plan";

export function createCutcar(
	asked: Readonly<Record<string, unknown>> = {},
): PropDrawn {
	const values = { does: section.of };
	const { does } = understood(values, mended(values, asked));
	const plays: Plays = section.plays[does];
	const { lies, ...held } = handling(section);
	const play = playing(plays, [0, lies, 0]);
	const object = play.object;
	object.matrixAutoUpdate = false;
	const materials = new Map<string, MeshStandardMaterial>();
	const shapes: BufferGeometry[] = [];
	/** One mesh for everything of the same finish that travels together. */
	function build(name: string, make: (put: Finish) => void) {
		if (plays[name] && !everSeen(plays[name])) return;
		const pieces = new Map<MeshStandardMaterial, Solid>();
		make((colour, metal = 0, opacity = 1) => {
			const key = [colour, metal, opacity].join("/");
			let material = materials.get(key);
			if (!material) {
				material = new MeshStandardMaterial({
					color: colour,
					metalness: metal,
					roughness: opacity < 1 ? 0.22 : 0.53,
					opacity,
					transparent: opacity < 1,
					depthWrite: opacity === 1,
					side: DoubleSide,
				});
				materials.set(key, material);
			}
			let piece = pieces.get(material);
			if (!piece) {
				piece = solid();
				pieces.set(material, piece);
			}
			return piece;
		});
		const group = new Group();
		group.name = name;
		group.position.y = -lies;
		(play.groups.get(name) ?? object).add(group);
		for (const [material, { position, normal, index }] of pieces) {
			if (!index.length) continue;
			const geometry = new BufferGeometry();
			geometry.setAttribute(
				"position",
				new BufferAttribute(Float32Array.from(position), 3),
			);
			geometry.setAttribute(
				"normal",
				new BufferAttribute(Float32Array.from(normal), 3),
			);
			geometry.setIndex(index);
			shapes.push(geometry);
			const mesh = new Mesh(geometry, material);
			mesh.receiveShadow = true;
			mesh.castShadow = !material.transparent;
			group.add(mesh);
		}
	}
	build("body", (put) => {
		body(put, does === "two-then-one");
		motor(put, axle);
	});
	build("pack", pack);
	build("mat", mat);
	build("microphone", microphone);
	build("front-motor", (put) => motor(put, -axle));
	build("wire", wire);
	build("blank", cover);
	play.set(-Infinity);
	return {
		object,
		lies,
		...held,
		runs: (seconds) => play.set(seconds),
		dispose() {
			for (const shape of shapes) shape.dispose();
			for (const finish of materials.values()) finish.dispose();
		},
	};
}
