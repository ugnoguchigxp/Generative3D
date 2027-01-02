/** この話の、竹で編んだ空のかご。近くで見る物と、遠くにたくさん置く軽い物。 */
import * as T from "three";

export const usual = {
	handle: "none",
	woven: "splints",
	stuff: "bamboo",
	wide: 0.36,
	side: 0.15,
} as const;
/** 遠くのかごの代わりの、面の少ない形。色と大きさは、同じ物から取る。 */
export function plain(sides: number) {
	const [brim, foot, high] = [usual.wide / 2, usual.wide * 0.39, usual.side];
	const side = [
		[0.0001, 0],
		[foot, 0],
		[brim * 0.95, high * 0.55],
		[brim, high],
		[brim * 0.9, high],
		[foot * 0.92, 0.012],
		[0.0001, 0.012],
	] as const;
	const shape = new T.LatheGeometry(
		side.map(([x, y]) => new T.Vector2(x, y)),
		sides,
	);
	const at = shape.getAttribute("position");
	const [body, rim] = [new T.Color("#c4a676"), new T.Color("#6f5238")];
	const color = new Float32Array(at.count * 3);
	for (let i = 0; i < at.count; i++)
		(at.getY(i) > high * 0.9 ? rim : body).toArray(color, i * 3);
	shape.setAttribute("color", new T.BufferAttribute(color, 3));
	return shape;
}
export const straw = () =>
	new T.MeshStandardMaterial({
		vertexColors: true,
		roughness: 0.72,
		side: T.DoubleSide,
	});
