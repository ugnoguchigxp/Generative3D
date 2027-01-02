import * as T from "three";
import { check } from "../../../src/explain/core/protocol";
import type { Element3D } from "../../../src/explain/core/scenario";
import type { Thing } from "../../../src/things/kit/thing";
import { box, mesh, free, progress, type Build } from "./shapes";
const palette: Record<string, number> = {
	oak: 0xb38258,
	"oak-in": 0xbe926f,
	iron: 0x525e63,
	glaze: 0x75b9b7,
	tin: 0x99abb2,
	wood: 0x956e51,
};
async function make(n: Element3D): Promise<Thing> {
	const v = n.values;
	if (n.key === "mug")
		return (await import("../../../src/things/mug")).mug({
			ear: v.ear as "round" | "none",
			high: Number(v.high),
			drink: v.drink as "tea",
		});
	if (n.key === "kettle")
		return (await import("../../../src/things/kettle")).kettle({
			high: Number(v.high),
		});
	return (await import("../../../src/things/chest")).chest({
		wide: Number(v.wide),
		bands: "iron",
	});
}
export const build: Build = async (nodes, s, signal) => {
	const body = new T.Group();
	const items = await Promise.all(nodes.map(make));
	signal.throwIfAborted();
	const ticks: ((p: number) => void)[] = [];
	const order: Element3D[] = [];
	function insert(n: Element3D) {
		if (order.includes(n)) return;
		const next = n.place?.nextTo;
		if (!next) {
			order.push(n);
			return;
		}
		const ref = nodes.find((t) => t.id === next)!;
		insert(ref);
		order.splice(order.indexOf(ref) + (n.place!.side === "left" ? 0 : 1), 0, n);
	}
	for (const n of nodes) insert(n);
	let edge = 0;
	try {
		for (const n of order) {
			if (n.place?.nextTo)
				check(
					order[order.indexOf(n) + (n.place.side === "left" ? 1 : -1)]?.id ===
						n.place.nextTo,
					"隣に置く空きがありません。",
				);
			const item = items[nodes.indexOf(n)]!,
				g = new T.Group();
			body.add(g);
			const joint = item.joints?.find((j) => j.name === "lid");
			for (const part of item.parts) {
				const m = mesh(
					part.shape,
					palette[part.stuff] ?? (n.key === "chest" ? 0xc6996c : 0x747c7d),
				);
				if (s.steps[s.step]!.highlight?.includes(n.id + "." + part.name))
					m.material.emissive.setHex(0x80532a);
				g.add(m);
				if (part.on === "lid" && joint?.turns) {
					const pivot = new T.Vector3(...joint.at);
					m.position.copy(pivot);
					m.geometry.translate(-pivot.x, -pivot.y, -pivot.z);
					const axis = new T.Vector3(...joint.turns.about);
					ticks.push((p) =>
						m.setRotationFromAxisAngle(
							axis,
							joint.turns!.most * progress(n, p),
						),
					);
				}
			}
			if (joint && n.key === "chest") {
				const pin = new T.Mesh(
					new T.CylinderGeometry(0.007, 0.007, Number(n.values.wide) * 1.04),
					new T.MeshBasicMaterial({ color: 0xffc67c }),
				);
				pin.rotation.z = Math.PI / 2;
				pin.position.set(...joint.at);
				g.add(pin);
			}
			if (n.key === "mug" && n.values.full === "yes" && item.fills) {
				const colors: Record<string, number> = {
					water: 0x89bed0,
					coffee: 0x673c29,
					milk: 0xfff5d9,
					tea: 0xb47334,
					"green-tea": 0x93a550,
				};
				const [r, y] = item.fills.inside.at(-1)!;
				const liquid = new T.Mesh(
					new T.CylinderGeometry(r, r, 0.003, 48),
					new T.MeshStandardMaterial({
						color: colors[n.values.drink!],
						roughness: 0.19,
					}),
				);
				liquid.position.y = y - 0.004;
				g.add(liquid);
			}
			if (n.key === "kettle") g.rotation.y = 0.94;
			const bounds = new T.Box3().setFromObject(g);
			g.position.x = edge - bounds.min.x;
			edge += bounds.max.x - bounds.min.x + 0.034;
		}
		check(edge - 0.034 <= 1.8, "机の幅を超えます。配置を減らしてください。");
		for (const g of body.children) g.position.x -= (edge - 0.034) / 2;
		const size = new T.Box3().setFromObject(body).getSize(new T.Vector3());
		const span = Math.max(size.x, size.y * 1.55, size.z);
		box(
			body,
			[0, -0.015 * span, 0],
			[span * 1.32, 0.03 * span, span * 1.1],
			0x778b91,
		);
		return {
			body,
			span: span * 1.26,
			tick: (p) => ticks.forEach((fn) => fn(p)),
		};
	} catch (error) {
		free(body);
		throw error;
	}
};
