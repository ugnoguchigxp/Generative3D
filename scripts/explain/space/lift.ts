import * as T from "three";
import { bridge, type Moves } from "../../../src/algorithms/bridge";
import { motion } from "../../../src/algorithms/bridge/motion";
import { type Build, progress } from "./shapes";
import { Assembly, iron, oak } from "./fabrication";
import { finished } from "./finish";
import { canal } from "./canal";

/** Rotate each stock piece about the same pin as in the stage. The hanger stays upright. */
function mounted(body: T.Group, name: string, piece: Moves) {
	const m = finished(piece.shape, name);
	if (!piece.hangs) m.geometry.translate(-piece.at[0], -piece.at[1], 0);
	body.add(m);
	const pose = (t: number) => {
		const { x, y, angle } = motion(piece, t);
		m.position.set(x, y, 0);
		m.rotation.z = angle;
	};
	pose(0);
	return pose;
}

export const build: Build = async ([n]) => {
	const wood = n!.key === "dutch-canal";
	// 17.60 m between centres over 3.692 m across the two trusses.
	const span = wood ? 11 : 17.56;
	const { shape, moves } = bridge(
		{
			style: wood ? "dutch" : "bascule",
			span,
			round: 0,
			paint: wood ? "white" : "red",
			water: 1.65,
			bed: 2.15,
		},
		12,
	);
	const body = new T.Group();
	body.add(finished(shape, "abutments"));
	const names = wood
		? ["timber-leaf", "balance", "hangers"]
		: ["west-leaf", "east-leaf"];
	const moving = moves.map((m, i) => mounted(body, names[i]!, m));
	const gates = canal(body, span);
	if (n!.values.occupied === "yes") {
		const box = new Assembly();
		box.box(oak, 0, 0.48, 0, 0.9, 0.9, 0.9, 0.02);
		for (const x of [-0.35, 0.35]) box.box(iron, x, 0.48, 0, 0.071, 0.92, 0.92);
		for (const z of [-0.46, 0.46])
			box.strut(0xc9915b, [-0.29, 0.07], [0.29, 0.89], z, 0.1, 0.042);
		body.add(box.finish("cargo"));
	}
	const stopTraffic = 1 / 16;
	let rise = 0;
	return {
		body,
		shadows: true,
		shot: (view) => {
			const y = wood ? 0.8 + 4.68 * rise : 0.71 + 2.27 * rise;
			if (view === "above")
				return { eye: [0, 61, 0.02], to: [0, 0, 0], frame: [span + 11, 12.4] };
			if (view === "side")
				return {
					eye: [0, y + 2, 72],
					to: [0, y, 0],
					frame: [span + 12.1, wood ? 10.4 + rise * 9.5 : 10.4 + rise * 3.2],
				};
			const focus = wood ? -0.54 + 4.77 * rise : -0.61 + 2.16 * rise;
			return {
				eye: [-32, focus + 31, 72],
				to: [0, focus, 0],
				frame: [span + 13.5, wood ? 13.72 + rise * 10.45 : 14.9 + rise * 5.32],
			};
		},
		tick: (p) => {
			const open = progress(n!, p);
			gates(open / stopTraffic);
			const travel = Math.max(0, (open - stopTraffic) / (1 - stopTraffic));
			for (const move of moving) move(travel);
			rise = Math.sin(Math.abs(moves[0]!.most) * travel);
		},
	};
};
