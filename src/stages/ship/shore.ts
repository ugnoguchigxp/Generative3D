import {
	BufferGeometry,
	Float32BufferAttribute,
	Mesh,
	ShaderMaterial,
} from "three";
import { randomOf } from "../../algorithms/random";
import { lighting, type Shared } from "../open-light";

/** Metres from the middle of the water to its edge, and after how many the land begins anew. */
const [EDGE, ROUND] = [330, 1500];
/** So many times it is there to either side: one sees no end of it, and none when it has gone by for one of them. */
const TIMES = 7;
/** From the water up: how far behind its edge, and what part of the height of the hills there. */
const RISES = [
	[0, 0],
	[14, 0.05],
	[70, 0.2],
	[190, 0.62],
	[330, 1],
	[520, 0.55],
] as const;
const [SAND, GRASS, WOOD]: [number, number, number][] = [
	[0.6, 0.55, 0.44],
	[0.36, 0.4, 0.27],
	[0.25, 0.31, 0.23],
];
const WALLS: [number, number, number][] = [
	[0.71, 0.68, 0.62],
	[0.62, 0.55, 0.48],
	[0.55, 0.58, 0.6],
];
const STEPS = 30;

/** Low land on both sides, as from a ship that comes into a harbour: hills with houses at their foot. */
export function shores(shared: Shared) {
	const random = randomOf(11, 5);
	const position: number[] = [],
		tint: number[] = [],
		index: number[] = [];
	const put = (at: readonly number[], of: readonly number[]) => {
		position.push(...at);
		tint.push(...of);
		return position.length / 3 - 1;
	};
	const high = (side: number, k: number) => {
		const a = (2 * Math.PI * k) / STEPS;
		return (
			38 +
			14 * Math.sin(a + side) +
			9 * Math.sin(3 * a + 2.1 * side) +
			5 * Math.sin(5 * a)
		);
	};
	for (const side of [-1, 1]) {
		const rows = RISES.map(([back, part], row) =>
			Array.from({ length: STEPS * TIMES + 1 }, (_, k) => {
				const wavy =
					22 * Math.sin((4 * Math.PI * k) / STEPS + side + row * 0.4);
				return put(
					[
						side * (EDGE + back + wavy),
						row ? 1 + part * high(side, k) : -1,
						(k / STEPS - TIMES / 2) * ROUND,
					],
					row < 2 ? SAND! : row < 4 ? GRASS! : WOOD!,
				);
			}),
		);
		for (let row = 1; row < rows.length; row++)
			for (let k = 0; k < STEPS * TIMES; k++) {
				const [a, b, c, d] = [
					rows[row - 1]![k]!,
					rows[row - 1]![k + 1]!,
					rows[row]![k + 1]!,
					rows[row]![k]!,
				];
				index.push(a, b, c, a, c, d);
			}
		const houses = Array.from({ length: 46 }, () => ({
			along: random() * ROUND,
			back: 34 + random() * 70,
			wide: 8 + random() * 10,
			high: 1 + random() * 5,
			of: WALLS[Math.floor(random() * WALLS.length)]!,
		}));
		for (let time = 0; time < TIMES; time++)
			for (const { along, back, wide, high: up, of } of houses) {
				const x = side * (EDGE + 22 + back),
					z = along + (time - TIMES / 2) * ROUND,
					deep = side * 12;
				const corners = [
					[x, z],
					[x, z + wide],
					[x + deep, z + wide],
					[x + deep, z],
				].map(([cx, cz]) => [
					put([cx!, 0, cz!], of),
					put([cx!, 6 + up, cz!], of),
				]);
				for (let i = 0; i < 4; i++) {
					const [[a, b], [d, c]] = [corners[i]!, corners[(i + 1) % 4]!];
					index.push(a!, d!, c!, a!, c!, b!);
				}
				index.push(...[0, 1, 2, 0, 2, 3].map((i) => corners[i]![1]!));
			}
	}
	const shape = new BufferGeometry();
	shape.setAttribute("position", new Float32BufferAttribute(position, 3));
	shape.setAttribute("color", new Float32BufferAttribute(tint, 3));
	shape.setIndex(index);
	const material = new ShaderMaterial({
		uniforms: shared,
		vertexColors: true,
		side: 2,
		vertexShader: `
    varying vec3 vAt,vTint;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      vAt=p.xyz;vTint=color;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
		fragmentShader: `
    ${lighting}
    varying vec3 vAt,vTint;
    void main(){
      vec3 eye=cameraPosition-vAt;
      float away=length(eye);
      vec3 view=eye/away;
      // (Flat faces: from here no more of them is seen.)
      vec3 n=normalize(cross(dFdx(vAt),dFdy(vAt)));
      if(dot(n,view)<0.)n=-n;
      // (Walls get what the ground before them throws back.)
      n=normalize(n+vec3(0.,1.1*(1.-abs(n.y)),0.));
      gl_FragColor=vec4(fogged(vTint*litWith(n,0.),away,view),1.);
    }`,
	});
	const land = new Mesh(shape, material);
	land.frustumCulled = false;
	return {
		land,
		/** It has gone by so far towards the stern. */
		goes(metres: number) {
			land.position.z = -(metres % ROUND);
		},
		dispose() {
			shape.dispose();
			material.dispose();
		},
	};
}
