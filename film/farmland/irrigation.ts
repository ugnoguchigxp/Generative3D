import * as T from "three";
import {
	gateWater,
	type DitchPlan,
	type GateState,
	type Opening,
} from "../../src/algorithms/farmland";
import { within } from "../../src/algorithms/limits";
import { beam, block, frameAt, works } from "../../src/algorithms/works";
import { standardWorks } from "../../src/parts/works/standard";
import { wooden } from "../strata/kit";
import {
	face,
	linedBank,
	movingWater,
	releaseLand,
	skin,
	soil,
	type Vertex,
} from "./surface";

type Section = DitchPlan["spans"][number]["from"];

function ribbon(
	into: number[],
	from: Section,
	to: Section,
	[a, y]: readonly [number, number],
	[b, h]: readonly [number, number],
) {
	const point = (
		{ at, side, bankY }: Section,
		u: number,
		drop: number,
	): Vertex => [at[0] + side[0] * u, bankY + drop, at[1] + side[1] * u];
	face(
		into,
		point(from, a, y),
		point(to, a, y),
		point(to, b, h),
		point(from, b, h),
	);
}
export function irrigate(
	plan: DitchPlan,
	{
		current = 0.43,
		tint = "#397a7c",
		aerated = false,
	}: {
		current?: number | readonly [number, number];
		tint?: string;
		aerated?: boolean;
	} = {},
) {
	const object = new T.Group();
	const bed: number[] = [];
	const sides: number[] = [];
	const half = plan.wide / 2;
	const rim = half + plan.slope * plan.deep;
	for (const { from, to, gap } of plan.spans) {
		ribbon(bed, from, to, [-half, -plan.deep], [half, -plan.deep]);
		for (const side of [-1, 1]) {
			const a = [side * half, -plan.deep] as const;
			const b = [side * rim, 0] as const;
			const c = [side * (rim + 0.085), -0.04] as const;
			const runs =
				gap?.side === side
					? [
							[from, gap.from],
							[gap.to, to],
						]
					: [[from, to]];
			for (const [start, end] of runs) {
				ribbon(sides, start!, end!, a, b);
				ribbon(sides, start!, end!, b, c);
			}
		}
	}
	const clay = soil("#63563d");
	const lining = plan.lining === "earth" ? clay : linedBank(plan.lining);
	object.add(skin(bed, clay), skin(sides, lining));
	const water = movingWater(tint, aerated ? 0.77 : 0.91, current, aerated);
	const positions = new T.BufferAttribute(
		new Float32Array(plan.spans.length * 18),
		3,
	).setUsage(T.DynamicDrawUsage);
	const surface = new T.BufferGeometry().setAttribute("position", positions);
	const layer = new T.Mesh(surface, water.material);
	layer.receiveShadow = true;
	layer.renderOrder = 4;
	object.add(layer);
	let lastDepth: number | undefined;
	function at(second: number, depth = plan.waterDepth) {
		if (lastDepth !== depth) {
			within("ditch water depth", depth, 0, plan.deep);
			lastDepth = depth;
			layer.visible = depth > 0;
			if (layer.visible) {
				const wet = half + plan.slope * depth;
				const height = depth - plan.deep;
				const vertices: number[] = [];
				for (const { from, to } of plan.spans)
					ribbon(vertices, from, to, [-wet, height], [wet, height]);
				positions.copyArray(vertices);
				positions.needsUpdate = true;
				layer.geometry.computeVertexNormals();
				layer.geometry.computeBoundingSphere();
			}
		}
		water.at(second);
	}
	at(0);
	return { object, at, dispose: () => releaseLand(object) };
}

export function sluice(gate: Opening, { sheet = true } = {}) {
	const object = new T.Group();
	const half = gate.wide / 2;
	const boardHeight = Math.max(0.64, gate.lift + 0.12);
	const pierHeight = boardHeight + gate.lift + 0.115;
	const pierWide = Math.min(0.24, gate.wide * 0.32);
	const reach = gate.deep / 2;
	object.position.set(gate.at[0], gate.sillY, gate.at[1]);
	object.rotation.y = gate.turn;

	const masonry = works();
	const frame = frameAt([0, 0, 0], 0);
	const courses = Math.ceil(pierHeight / 0.29);
	for (const side of [-1, 1]) {
		const x = side * (half + pierWide * 0.49);
		for (let i = 0; i < courses; i++) {
			const h = (pierHeight - 0.06) / courses;
			block(
				masonry,
				frame,
				[x, (i + 0.5) * h - 0.014, 0],
				[pierWide, h, gate.deep + 0.17],
				{ stuff: "dressed", seed: i + (side + 1) * 3 },
			);
		}
		block(
			masonry,
			frame,
			[x, pierHeight - 0.028, 0],
			[pierWide + 0.05, 0.081, gate.deep + 0.23],
			{ stuff: "dressed", shade: 1.06 },
		);
	}
	const sill = new T.Mesh(
		new T.BoxGeometry(gate.wide + 2 * pierWide, 0.1, gate.deep + 0.49),
		soil("#737567"),
	);
	sill.position.set(0, -0.05, 0.16);
	sill.receiveShadow = true;
	object.add(standardWorks(masonry), sill);
	const iron = new T.MeshStandardMaterial({
		color: "#3b423a",
		metalness: 0.31,
		roughness: 0.61,
	});
	for (const x of [-half + 0.021, half - 0.021])
		for (const z of [-0.05, 0.05]) {
			const rail = new T.Mesh(
				new T.BoxGeometry(0.033, pierHeight - 0.07, 0.024),
				iron,
			);
			rail.position.set(x, (pierHeight - 0.07) / 2, z);
			object.add(rail);
		}
	const leaf = new T.Group();
	const planks = works();
	for (let i = 0; i < 4; i++) {
		const high = boardHeight / 4;
		beam(
			planks,
			[-half, (i + 0.5) * high, 0],
			[half, (i + 0.5) * high, 0],
			[high * 0.989, 0.075],
			{ stuff: "plank", seed: 3 + i * 11, rough: 0, shade: 0.72 + i * 0.025 },
		);
	}
	leaf.add(standardWorks(planks));
	const brace = wooden("#64513c", "x");
	const braceMesh = new T.Mesh(
		new T.BoxGeometry(gate.wide * 0.96, 0.08, 0.044),
		brace,
	);
	braceMesh.position.set(0, boardHeight - 0.046, -0.05);
	leaf.add(braceMesh);
	const strap = new T.BoxGeometry(0.048, boardHeight * 0.93, 0.019);
	const bolt = new T.CylinderGeometry(0.016, 0.018, 0.012, 8).rotateX(
		Math.PI / 2,
	);
	const eye = new T.TorusGeometry(0.053, 0.014, 7, 22);
	for (const x of [-half * 0.59, half * 0.59]) {
		const band = new T.Mesh(strap, iron);
		band.position.set(x, boardHeight * 0.507, 0.045);
		const ring = new T.Mesh(eye, iron);
		ring.position.set(x, boardHeight + 0.023, 0.055);
		leaf.add(band, ring);
		for (const portion of [0.13, 0.36, 0.62, 0.86]) {
			const pin = new T.Mesh(bolt, iron);
			pin.position.set(x, portion * boardHeight, 0.061);
			leaf.add(pin);
		}
	}
	leaf.traverse((item) => {
		if (item instanceof T.Mesh) item.castShadow = item.receiveShadow = true;
	});
	object.add(leaf);

	const water = movingWater("#5b9c90", 0.88, 0.28);
	const flow = new T.Mesh(
		new T.PlaneGeometry(gate.wide * 0.992, 1, 1, 3),
		water.material,
	);
	flow.renderOrder = 5;
	flow.frustumCulled = false;
	object.add(flow);
	const p = flow.geometry.getAttribute("position");
	function at(second: number, state: GateState) {
		const { lift, gap } = gateWater(gate, state);
		leaf.position.y = lift;
		flow.visible = sheet && gap > 0;
		if (!flow.visible) return;
		const pool = state.upstream - gate.sillY;
		const fall = Math.max(-0.045, state.downstream - gate.sillY);
		const rows = [
			[-reach - 0.56, fall],
			[-0.055, gap * 0.85],
			[0.042, gap * 0.96],
			[reach + 0.3, pool],
		] as const;
		for (const [j, [z, y]] of rows.entries())
			for (let i = j * 2; i < j * 2 + 2; i++) p.setXYZ(i, p.getX(i), y, z);
		p.needsUpdate = true;
		flow.geometry.computeVertexNormals();
		water.at(second);
	}
	at(0, { open: 0, upstream: gate.sillY, downstream: gate.sillY });
	return { object, at, dispose: () => releaseLand(object) };
}
