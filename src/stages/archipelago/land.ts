import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial } from "three";
import { lighting, type Shared } from "../open-light";
import type { Shore } from "./ground";

/** The water and the sand share grid crossings. A final ring of deep water reaches the horizon. */
export function shoreMeshes({ group, local, level }: Shore, shared: Shared) {
	const { bed, reef, shelter } = group;
	const n = bed.cells,
		m = n + 2,
		count = m * m;
	const bank = new Float32Array(count * 3),
		sea = new Float32Array(count * 3);
	const depths = new Float32Array(count),
		masks = new Float32Array(count * 2);
	const dry: number[] = [],
		wet: number[] = [];
	// A single strip can span many cells of open ocean or flat lagoon. Preserve every
	// crossing at the shore, and every change of depth, shelter or breaker strength.
	const same = (i: number, j: number) =>
		depths[i] === depths[j] &&
		masks[2 * i] === masks[2 * j] &&
		masks[2 * i + 1] === masks[2 * j + 1];
	const place = (i: number) =>
		i === 0
			? -12000
			: i === n + 1
				? 12000
				: ((i - 0.5 - n / 2) * bed.metres) / n;
	for (let z = 0; z < m; z++) {
		let strip = -1;
		for (let x = 0; x < m; x++) {
			const id = z * m + x;
			const k = z === 0 || x === 0 || x > n || z > n ? -1 : (z - 1) * n + x - 1;
			const [u, v] = local(place(x), place(z)),
				h = bed.height[k] ?? -12;
			bank.set([u, h + level, v], id * 3);
			sea.set([u, level, v], id * 3);
			depths[id] = -h;
			masks.set([(reef[k] ?? 0) / 255, (shelter[k] ?? 0) / 255], id * 2);
			if (!x || !z) continue;
			const a = id - m - 1,
				b = id - m,
				c = id - 1;
			const low = Math.min(depths[a]!, depths[b]!, depths[c]!, -h);
			const high = Math.max(depths[a]!, depths[b]!, depths[c]!, -h);
			if (low <= 0) dry.push(a, c, id, a, id, b);
			if (high < 0) {
				strip = -1;
				continue;
			}
			const uniform = same(id, a) && same(id, b) && same(id, c);
			if (uniform && strip >= 0) {
				wet[strip + 2] = wet[strip + 4] = id;
				wet[strip + 5] = b;
			} else {
				strip = uniform ? wet.length : -1;
				wet.push(a, c, id, a, id, b);
			}
		}
	}
	const land = new BufferGeometry();
	land.setAttribute("position", new BufferAttribute(bank, 3));
	land.setIndex(dry);
	land.computeVertexNormals();
	const face = new BufferGeometry();
	face.setAttribute("position", new BufferAttribute(sea, 3));
	face.setAttribute("aDepth", new BufferAttribute(depths, 1));
	face.setAttribute(
		"aSea",
		new BufferAttribute(new Float32Array(count).fill(1), 1),
	);
	face.setAttribute("aReef", new BufferAttribute(masks, 2));
	face.setIndex(wet);
	const material = new ShaderMaterial({
		uniforms: { ...shared, uLevel: { value: level } },
		vertexShader: /* glsl */ `
 varying vec3 vHere,vNormal;
 void main(){
  vHere=position;
  vNormal=normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }
 `,
		fragmentShader: /* glsl */ `
 ${lighting}
 uniform float uLevel;
 varying vec3 vHere,vNormal;
 void main(){
  vec3 n=normalize(vNormal);
  vec3 toward=cameraPosition-vHere;
  vec3 view=normalize(toward);
  float h=vHere.y-uLevel;
  vec2 p=vHere.xz;
  float patches=fbm2(p*.16);
  float grit=fbm2(p*3.)-.5;
  float speck=hash(floor(vHere*84.))-.5;
  float near=1.-smoothstep(12.,70.,length(toward));
  vec3 sand=mix(vec3(.66,.58,.456),vec3(.89,.83,.704),patches);
  sand*=.73+.27*smoothstep(.02,1.05,h);
  vec3 leaf=mix(vec3(.106,.226,.142),vec3(.364,.47,.204),patches);
  float cover=smoothstep(2.16,3.63,h+1.75*(patches-.52)+grit*.52);
  vec3 colour=mix(sand,leaf,cover);
  colour=mix(colour,vec3(.34,.327,.293)*(.76+.48*patches),1.-smoothstep(.6,.85,n.y+.16*grit));
  colour*=1.+near*(grit*.23+.13*speck);
  vec3 light=litWith(n,shadowAt(vHere,n));
  colour=weathered(colour*light,n,view,light,.0);
  gl_FragColor=vec4(fogged(colour,length(toward),view),1.);
 }
 `,
	});
	return { land: new Mesh(land, material), face };
}
