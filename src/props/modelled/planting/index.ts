import {
	DoubleSide,
	Group,
	LatheGeometry,
	Mesh,
	MeshLambertMaterial,
	Path,
	Shape,
	ShapeGeometry,
	Vector2,
} from "three";
import { mended, understood } from "../../../algorithms/values";
import { growingTree } from "../../../parts/trees/growing";
import type { PropDrawn } from "../../../player/drawn";
import { handling } from "..";
import { grains } from "./grains";
import { vessel } from "./plan";
import { season, youngWillow } from "./years";

const circle = Math.PI * 2;
/** The clay rim is just above the ground. The sheet of tin has an opening of radius six centimetres for the stem. */
function pot() {
	const lid = new Shape();
	lid.absarc(0, 0, 0.306, 0, circle, false);
	for (const [r, count, hole] of [
		[0, 1, 0.06],
		[0.12, 5, 0.012],
		[0.185, 8, 0.012],
		[0.25, 10, 0.012],
	] as const) {
		for (let i = 0; i < count; i++) {
			const a = (circle * i) / count;
			const path = new Path();
			path.absarc(r * Math.cos(a), r * Math.sin(a), hole, 0, circle, true);
			lid.holes.push(path);
		}
	}
	const metal = new ShapeGeometry(lid, 12)
		.rotateX(-Math.PI / 2)
		.translate(0, 0.09, 0);
	const lathe = (profile: [number, number][]) =>
		new LatheGeometry(
			profile.map(([x, y]) => new Vector2(x, y)),
			48,
		);
	const paint = (geometry: LatheGeometry | ShapeGeometry, color: number) => {
		const piece = new Mesh(
			geometry,
			new MeshLambertMaterial({ color, side: DoubleSide }),
		);
		piece.castShadow = piece.receiveShadow = true;
		return piece;
	};
	return [
		paint(
			lathe([
				[0.66, 0],
				[0.58, 0.013],
				[0.42, 0.022],
				[0.318, 0.019],
			]),
			0x886549,
		),
		paint(
			lathe([
				[0.31, 0],
				[0.32, 0.054],
				[0.342, 0.057],
				[0.345, 0.089],
				[0.336, 0.098],
				[0.305, 0.098],
				[0.299, 0.078],
			]),
			0xb26c48,
		),
		paint(
			lathe([
				[0.306, 0.076],
				[0.2, 0.079],
				[0, 0.081],
			]),
			0x604531,
		),
		paint(metal, 0xb2b8b5),
	];
}

export function createWillow(
	asked: Readonly<Record<string, unknown>> = {},
): PropDrawn {
	const values = { does: vessel.of };
	const { does } = understood(values, mended(values, asked));
	const held = handling(vessel);
	const object = new Group();
	object.matrixAutoUpdate = false;
	const ground = new Group();
	ground.position.y = -held.lies;
	object.add(ground);
	const pieces = pot();
	const branches = youngWillow();
	const willow = growingTree(branches);
	willow.object.position.y = 0.078;
	ground.add(...pieces, willow.object);
	const drops =
		does === "grows" || does === "of-air"
			? grains(branches.tree, does === "of-air" ? willow.anchors : undefined)
			: undefined;
	if (drops) willow.object.add(drops.dots);
	function runs(seconds: number) {
		willow.set(
			season(
				does === "grown" ? Infinity : does === "planted" ? -Infinity : seconds,
			),
		);
		drops?.set(seconds);
	}
	runs(-Infinity);
	return {
		object,
		...held,
		runs,
		dispose() {
			for (const piece of pieces) {
				piece.geometry.dispose();
				piece.material.dispose();
			}
			drops?.dispose();
			willow.dispose();
		},
	};
}
