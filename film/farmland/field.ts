import * as T from "three";
import {
	fieldZ,
	fieldWater,
	planted,
	type FieldPlan,
	type Sowing,
} from "../../src/algorithms/farmland";
import { within } from "../../src/algorithms/limits";
import { stillWater, type Wake } from "../stillwater";
import { cropGeometry } from "./plants";
import { furrowSurface } from "./ridges";
import {
	face,
	movingWater,
	releaseLand,
	skin,
	soil,
	type Vertex,
} from "./surface";

export type FieldView = Sowing & { waterDepth?: number };
export type FieldChange = {
	growth?: number;
	waterDepth?: number;
	tint?: T.ColorRepresentation;
	wakes?: readonly Wake[];
};
type FieldLook = {
	close?: boolean;
	reflection?: boolean | NonNullable<Parameters<typeof stillWater>[1]>;
	shallowWater?: boolean;
	plantFilter?: (x: number, z: number) => boolean;
};
const curveSamples = 24;

function bentBed(plan: FieldPlan, geometry: T.BufferGeometry) {
	if (!plan.bow && !plan.outline) return geometry;
	const p = geometry.getAttribute("position");
	for (let i = 0; i < p.count; i++)
		p.setZ(i, fieldZ(plan, p.getX(i), p.getZ(i)));
	geometry.computeVertexNormals();
	return geometry;
}

function banksOf(plan: FieldPlan) {
	const ground: number[] = [];
	const crest: number[] = [];
	const y = [0, plan.bank.high, plan.bank.high, 0];
	for (const { from, to } of plan.banks) {
		const across =
			(plan.bow !== 0 || plan.outline) && from[0]![0] !== to[0]![0];
		const count = across ? (plan.outline ? 48 : curveSamples) : 1;
		const edge = (t: number, i: number): Vertex => {
			const a = from[i]!;
			const b = to[i]!;
			const x = a[0] * (1 - t) + b[0] * t;
			return [x, y[i]!, fieldZ(plan, x, a[1] * (1 - t) + b[1] * t)];
		};
		for (let s = 0; s < count; s++)
			for (let k = 0; k < 3; k++)
				face(
					k === 1 ? crest : ground,
					edge(s / count, k),
					edge((s + 1) / count, k),
					edge((s + 1) / count, k + 1),
					edge(s / count, k + 1),
				);
	}
	const side = soil("#766043");
	const top = soil("#77824e");
	return [skin(ground, side), skin(crest, top)];
}

export function cultivate(
	plan: FieldPlan,
	views: readonly FieldView[],
	seed: number,
	{
		close = true,
		reflection = false,
		shallowWater = false,
		plantFilter,
	}: FieldLook = {},
) {
	if (!views.length) throw new RangeError("the field needs at least one view");
	const object = new T.Group();
	object.position.set(plan.at[0], plan.bed, plan.at[1]);
	object.rotation.y = plan.turn;
	const segments = plan.outline ? 48 : plan.bow ? curveSamples : 1;
	const bedShape = new T.BoxGeometry(plan.wide, 0.22, plan.deep, segments);
	const bed = new T.Mesh(bentBed(plan, bedShape), soil("#806247"));
	bed.position.y = -0.11;
	bed.receiveShadow = true;
	object.add(bed);
	if (plan.banks.length) object.add(...banksOf(plan));

	const surface = new T.PlaneGeometry(1, 1, segments).rotateX(-Math.PI / 2);
	const water = movingWater("#527e72", 0.75);
	const real = reflection
		? stillWater(surface, {
				colour: "#426f6b",
				thick: 0.54,
				ripple: 0.48,
				flow: [0, 0],
				wide: 640,
				...(typeof reflection === "object" ? reflection : {}),
			})
		: undefined;
	const pool = real?.object ?? new T.Mesh(surface, water.material);
	if (real) {
		surface.dispose();
		water.material.dispose();
		real.light([-3, 4.7, 3], "#ffe4b0");
	}
	pool.renderOrder = 3;
	object.add(pool);
	const p = pool.geometry.getAttribute("position");
	const straight =
		plan.bow || plan.outline
			? Array.from({ length: p.count }, (_, i) =>
					real ? -p.getY(i) : p.getZ(i),
				)
			: [];
	let lastDepth: number | undefined;

	const foliage = new T.MeshStandardMaterial({
		side: T.DoubleSide,
		vertexColors: true,
		roughness: 0.86,
	});
	const earth = soil("#956247");
	const geometries = new Map<string, T.BufferGeometry>();
	const states = views.map(({ waterDepth = 0, ...sowing }) => {
		const crop = planted(plan, sowing, seed);
		const sites = plantFilter
			? crop.sites.filter(({ x, z }) => plantFilter(x, z))
			: crop.sites;
		const root = new T.Group();
		let leaves: T.InstancedMesh | undefined;
		if (sites.length > 0 && sowing.kind !== "fallow") {
			const key = JSON.stringify([sowing.kind, sowing.form]);
			let shape = geometries.get(key);
			if (!shape) {
				shape = cropGeometry(sowing, close);
				geometries.set(key, shape);
			}
			leaves = new T.InstancedMesh(shape, foliage, sites.length);
			const matrix = new T.Matrix4();
			const scale = new T.Vector3();
			const colour = new T.Color();
			for (const [i, { x, z, turn, size }] of sites.entries()) {
				matrix
					.makeRotationY(turn)
					.scale(scale.setScalar(size))
					.setPosition(x, 0, z);
				leaves.setMatrixAt(i, matrix);
				leaves.setColorAt(
					i,
					colour.setRGB(
						0.81 + size * 0.17,
						0.76 + size * 0.22,
						0.77 + size * 0.15,
					),
				);
			}
			leaves.position.y = (crop.ridge?.high ?? 0) * 0.9;
			leaves.castShadow = close;
			leaves.receiveShadow = true;
			leaves.frustumCulled = false;
			root.add(leaves);
		}
		if (crop.ridge) {
			const ridge = new T.Mesh(
				bentBed(plan, furrowSurface(crop.centres, crop.ridge, plan.deep)),
				earth,
			);
			ridge.receiveShadow = true;
			root.add(ridge);
		}
		root.visible = false;
		object.add(root);
		fieldWater(plan, waterDepth);
		return {
			root,
			leaves,
			growth: crop.growth,
			scale: crop.scale,
			waterDepth,
			hasRidges: !!crop.ridge,
		};
	});
	if (!states.some(({ leaves }) => leaves)) foliage.dispose();
	if (!states.some(({ hasRidges }) => hasRidges)) earth.dispose();

	let shown: (typeof states)[number] | undefined;
	function at(second: number, view = 0, change: FieldChange = {}) {
		const state = states[view];
		if (!state) throw new RangeError(`unknown field view ${view}`);
		if (shown !== state) {
			if (shown) shown.root.visible = false;
			state.root.visible = true;
			shown = state;
		}
		const growth = change.growth ?? state.growth;
		within("crop growth", growth, 0, 1);
		if (state.leaves) {
			foliage.color.set(change.tint ?? 0xffffff);
			const leaves = state.leaves;
			const height = state.scale * (0.18 + 0.82 * growth);
			const spread = state.scale * (0.42 + 0.58 * growth);
			const sway =
				(Math.sin(second * 2.12 + plan.at[0] * 0.23) +
					0.42 * Math.sin(second * 3.73)) *
				(close ? 0.061 : 0.039);
			leaves.matrixAutoUpdate = false;
			leaves.matrix.set(
				spread,
				sway,
				0,
				0,
				0,
				height,
				0,
				leaves.position.y,
				0,
				sway * 0.35,
				spread,
				0,
				0,
				0,
				0,
				1,
			);
			leaves.matrixWorldNeedsUpdate = true;
		}
		const wet = fieldWater(plan, change.waterDepth ?? state.waterDepth);
		pool.visible = !!wet;
		if (wet) {
			pool.position.set(wet.x, wet.y, wet.z);
			if (straight.length && lastDepth !== wet.y) {
				for (const [i, z] of straight.entries()) {
					const x = wet.x + p.getX(i) * wet.wide;
					const plainZ = wet.z + z * wet.deep;
					const curvedZ = (fieldZ(plan, x, plainZ) - wet.z) / wet.deep;
					if (real) p.setY(i, -curvedZ);
					else p.setZ(i, curvedZ);
				}
				p.needsUpdate = true;
				pool.geometry.computeBoundingSphere();
				lastDepth = wet.y;
			}
			if (real) {
				pool.scale.set(wet.wide, wet.deep, 1);
				real.at(second, change.wakes);
			} else {
				pool.scale.set(wet.wide, 1, wet.deep);
				if (shallowWater)
					water.material.opacity = 0.75 * Math.min(1, wet.y / 0.012);
				water.at(second);
			}
		}
	}
	at(0);
	return {
		object,
		at,
		light: real?.light,
		dispose() {
			if (real) {
				real.dispose();
				pool.removeFromParent();
			}
			releaseLand(object);
		},
	};
}
