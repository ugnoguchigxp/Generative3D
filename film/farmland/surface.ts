import * as T from "three";
import { skinned } from "../strata/kit";

export type Vertex = readonly [x: number, y: number, z: number];
export function face(
	into: number[],
	a: Vertex,
	b: Vertex,
	c: Vertex,
	d: Vertex,
) {
	into.push(...a, ...b, ...c, ...a, ...c, ...d);
}
export function shapeOf(positions: number[]) {
	const shape = new T.BufferGeometry();
	shape.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
	shape.computeVertexNormals();
	return shape;
}
export function skin(positions: number[], material: T.Material) {
	const mesh = new T.Mesh(shapeOf(positions), material);
	mesh.receiveShadow = true;
	return mesh;
}

export function soil(colour: string, roughness = 0.91) {
	return skinned({
		color: colour,
		roughness,
		side: T.DoubleSide,
		bump: 0.046,
		paint: `
float clods = f3(p * 10.);
float grit = n3(p * 63.);
float crumbs = smoothstep(.24, .74, clods);
b = .55 * crumbs + .17 * grit;
c *= .70 + .50 * crumbs + .12 * grit + .15 * n3(p * 3.8);
`,
	});
}

export function linedBank(finish: "stone" | "concrete") {
	return skinned({
		color: finish === "concrete" ? "#8b8875" : "#787866",
		side: T.DoubleSide,
		bump: 0.042,
		paint:
			finish === "concrete"
				? "b=f3(p*15.); c*=.78+.28*b; c*=1.-.14*smoothstep(.979,.998,fract(p.x*.54+p.z*.54));"
				: "vec3 q=p*vec3(3.1,7.,3.1); float row=floor(q.y); float x=fract(q.x+q.z+row*.37); float seam=smoothstep(.0,.055,min(x,fract(q.y))); b=f3(p*12.); c*=mix(.58,.83+.28*b,seam);",
	});
}

export function movingWater(
	colour: string,
	base: number,
	flow: number | readonly [number, number] = 0,
	aerated = false,
) {
	const second = { value: 0 };
	const [x, z] = typeof flow === "number" ? [flow, 0] : flow;
	const material = skinned({
		color: colour,
		roughness: aerated ? 0.29 : 0.42,
		transparent: true,
		opacity: base,
		depthWrite: false,
		side: T.DoubleSide,
		bump: aerated ? 0.034 : 0.026,
		uniforms: {
			fieldWaterTime: second,
			fieldFlowX: { value: x },
			fieldFlowZ: { value: z },
		},
		paint: `
vec2 q = p.xz - fieldWaterTime * vec2(fieldFlowX, fieldFlowZ);
float ripple = n3(vec3(q * vec2(1.9,4.2), fieldWaterTime * .34));
float swell = n3(vec3(q * vec2(.38, .72), fieldWaterTime * .14));
b = .48*ripple + .43*swell;
c = mix(c * .79, c * 1.36, swell) + vec3(.022,.036,.039)*smoothstep(.52,.83,ripple);
${
	aerated
		? `
vec2 along = normalize(vec2(fieldFlowX, fieldFlowZ));
float across = dot(p.xz, vec2(along.y,-along.x));
float down = dot(q,along) - p.y * .42;
float pitch = 1. - abs(normalize(cross(dFdx(p), dFdy(p))).y);
float threads = n3(vec3(across * 43. + .65 * sin(down * 7.), down * 7., .5));
float flecks = n3(vec3(across * 76., down * 29., fieldWaterTime * .8));
float bubbles = smoothstep(.48,.86,threads * .71 + flecks * .29);
c = mix(c * .62, c * 1.45, threads) + vec3(.12,.17,.165) * bubbles * (.68 + .65 * pitch);
b = .27 * ripple + .31 * threads + .24 * flecks;
`
		: ""
}
`,
	});
	return {
		material,
		at: (t: number) => {
			second.value = t;
		},
	};
}

export function releaseLand(root: T.Object3D) {
	const geometries = new Set<T.BufferGeometry>();
	const materials = new Set<T.Material>();
	root.traverse((item) => {
		if (item instanceof T.InstancedMesh) item.dispose();
		if (!(item instanceof T.Mesh)) return;
		geometries.add(item.geometry);
		for (const material of [item.material].flat()) materials.add(material);
	});
	for (const geometry of geometries) geometry.dispose();
	for (const material of materials) material.dispose();
	root.removeFromParent();
}
