import * as T from "three";
import { gearing } from "../../../src/algorithms/gear/gearing";
import { findNode } from "../../../src/explain/core/scenario";
import { rotation } from "../../../src/explain/core/evidence";
import { mesh, type Build } from "./shapes";
export const build: Build = async (nodes, s) => {
	const pair = nodes.find((n) => n.key === "pair")!;
	const v = findNode(s, pair.from!).values;
	const teeth = Number(v.teeth),
		others = Number(v.others);
	const { wheels } = gearing("pair", { teeth, others });
	if (wheels[1]!.ratio !== rotation(teeth, others))
		throw new Error("回転比に不一致があります。");
	const body = new T.Group();
	const highlight = s.steps[s.step]!.highlight;
	const turn = wheels.map(({ shape, ratio, at: [x, y], teeth: count }, i) => {
		const g = new T.Group();
		const m = mesh(shape, i ? 0xe8ac6a : 0x48a9ab, true);
		m.geometry.translate(-x, -y, 0);
		if (highlight?.includes(pair.id + (i ? ".driven" : ".driver")))
			m.material.emissive.setHex(0x80532a);
		g.add(m);
		const point = new T.Mesh(
			new T.SphereGeometry(0.004),
			new T.MeshBasicMaterial({ color: 0xfff4c4 }),
		);
		point.position.set(count * 0.004, 0, 0.02);
		g.add(point);
		g.position.x = x;
		body.add(g);
		return (p: number) => {
			g.rotation.z = 2 * Math.PI * p * ratio;
		};
	});
	return {
		body,
		span: (teeth + others + 3) * 0.01,
		tick: (p) => turn.forEach((fn) => fn(p)),
	};
};
