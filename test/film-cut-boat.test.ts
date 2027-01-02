import { expect, test } from "bun:test";
import { Box3, Mesh, Vector3, type Group } from "three";
import { boat } from "../src/things/boat";
import { cutBoat } from "../film/cut-boat/boat";

function span(piece: Group) {
	const box = new Box3().setFromObject(piece);
	return [box.min.z, box.max.z];
}
test("both sets of eight fit the shared rowing hull, with three intact seats and closed cuts", () => {
	const sets = [cutBoat("original"), cutBoat("replacement")];
	const shared = boat({ kind: "rowing", paint: "bare" }, 7);
	for (const set of sets) {
		expect(set).toHaveLength(8);
		const box = new Box3();
		let seats = 0;
		for (const [i, piece] of set.entries()) {
			box.expandByObject(piece);
			expect(piece.name).toBe("section-" + (i + 1));
			expect(piece.children.filter((c) => c.name === "end")).toHaveLength(
				i === 0 || i === 7 ? 1 : 2,
			);
			if (piece.getObjectByName("fitted-oak")) seats++;
			for (const child of piece.children) {
				expect(child).toBeInstanceOf(Mesh);
				if (child instanceof Mesh) {
					expect(child.geometry.index.count).toBeGreaterThan(0);
					expect(
						child.geometry
							.getAttribute("position")
							.array.every(Number.isFinite),
					).toBe(true);
				}
			}
			if (i) expect(span(piece)[1]).toBeCloseTo(span(set[i - 1]!)[0]!, 5);
		}
		expect(seats).toBe(3);
		const size = box.getSize(new Vector3());
		expect(size.z).toBeCloseTo(shared.size[2], 5);
		expect(size.y).toBeCloseTo(shared.size[1], 5);
		expect(size.x).toBeCloseTo(shared.size[0], 5);
	}
	const [old, fresh] = sets;
	for (const [i, piece] of old!.entries())
		expect(span(fresh![i]!)).toEqual(span(piece));
	const eye = old![0]!.getObjectByName("hull") as Mesh;
	const wave = fresh![0]!.getObjectByName("hull") as Mesh;
	expect(eye.geometry.attributes.position!.array).toEqual(
		wave.geometry.attributes.position!.array,
	);
	expect(eye.material).not.toBe(wave.material);
});
