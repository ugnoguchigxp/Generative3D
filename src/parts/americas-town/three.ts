/** Three districts share the four models, their materials and the tree shapes. */
import {
	DataTexture,
	LinearFilter,
	Group,
	InstancedMesh,
	LOD,
	Matrix4,
	Mesh,
	MeshStandardMaterial,
	DoubleSide,
	PlaneGeometry,
	ShaderMaterial,
	type Texture,
} from "three";
import { bank, type Town } from "../../algorithms/americas-town";
import {
	groundWear,
	resolution,
	left,
	top,
	extent,
} from "../../algorithms/americas-town/wear";
import { stuffs } from "../../algorithms/house/stuffs";
import { americasHouse, homes } from "../../algorithms/americas-town/build";
import { finish, type Batch } from "../../algorithms/americas-town/craft";
import { moorings } from "../../algorithms/americas-town/work";
import { terrain, ridges } from "../../algorithms/americas-town/land";
import {
	foliage,
	planting,
	type Plant,
} from "../../algorithms/americas-town/growth";
import { landmarkMaterial } from "../landmarks/three";
import { atFront, builtGeometry } from "../grounds/shape";
import { fetchProps, distances, type PropShapes } from "../models/read";
import { createPlants } from "../medina/plants";
import { groundNoise as noise } from "../climate/glsl";
const groundNoise =
	"float hash(vec3 p){p=fract(p*0.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}\n" +
	noise;

const files = {
	acalli: new URL("./assets/acalli.glb?no-inline", import.meta.url),
	maizeBasket: new URL("./assets/maizeBasket.glb?no-inline", import.meta.url),
	metate: new URL("./assets/metate.glb?no-inline", import.meta.url),
	urpu: new URL("./assets/urpu.glb?no-inline", import.meta.url),
};
export const loadAmericasModels = () => fetchProps(files);
type Stock = PropShapes<keyof typeof files>;
const geometry = (shape: Batch["shape"]) =>
	builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]);
/** A continuous grain across the joins of paths, blocks of dressed stone and adobe. */
function weathered(wear?: DataTexture) {
	const mat = landmarkMaterial(),
		compile = mat.onBeforeCompile;
	mat.customProgramCacheKey = () => "americas-town-earth";
	mat.onBeforeCompile = (shader, renderer) => {
		compile.call(mat, shader, renderer);
		shader.uniforms.uWear = { value: wear ?? null };
		shader.fragmentShader =
			"uniform sampler2D uWear;\n" +
			shader.fragmentShader.replace(
				"#include <alphamap_fragment>",
				`
  #include <alphamap_fragment>
  vec2 soilUV=abs(vOut.y)>.65?vPlace.xz:vec2(vPlace.x+vPlace.z,vPlace.y);
  soilUV+=.061*vec2(noise2(soilUV*3.2),noise2(soilUV*2.9+37.));
  float variegation=fbm2(soilUV*.83);
  float grit=(noise2(soilUV*86.)-.5)*distinct(.04,px_);
  float silt=fbm2(soilUV*11.3);
  float soilMask=smoothstep(.72,.98,vOut.y);
  float pebbles=smoothstep(.67,.82,silt)*distinct(.09,px_);
  diffuseColor.rgb*=1.+(.36*(variegation-.5)+.39*(silt-.5)+.32*grit-.26*pebbles)*mix(.48,1.,soilMask);
  if((vStuff.y==${finish.ground}.||vStuff.y==${finish.clearing}.) && soilMask>.5){
    vec2 coord=(vPlace.xz-vec2(${left}.,${top}.)+.14*(vec2(variegation,silt)-.5))/${extent}.;
    vec4 marks=texture2D(uWear,coord);
    float track=smoothstep(.13,.92,marks.g+.42*(variegation-.5)+.25*(silt-.5));
    float damp=smoothstep(.16,.96,marks.b+.23*silt-.1);
    float speck=smoothstep(.7,.92,noise2(vPlace.xz*38.))*distinct(.065,px_);
    vec3 clay=diffuseColor.rgb*(1.+.43*(variegation-.5)+.75*(silt-.5)+.49*grit);
    vec3 worn=mix(diffuseColor.rgb,lit_(vTint*vec3(1.09,1.1,1.11)),.64);
    diffuseColor.rgb=mix(clay,worn,track)*(1.+.6*speck*(1.-track)-.65*marks.r);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.4,.53,.41),damp);
    if(vStuff.y==${finish.clearing}.){
      float edge=smoothstep(.12,.71,marks.a+.61*(variegation-.5)+.41*(silt-.5)+.15*grit);
      vec3 sod=lit_(vec3(.441,.477,.235))*(.58+.47*variegation+.29*silt+.36*grit);
      diffuseColor.rgb=mix(sod,diffuseColor.rgb,max(edge,track));
    }
    skin_.gloss=.3*damp+.09*track;
    skin_.relief+=.011*(silt-.5)*(1.-.8*track)+.004*speck;
  }else if(vStuff.y==${finish.adobe}. || vStuff.y==${finish.plaster}.){
    float height=vRise-(vStuff.y==${finish.plaster}. ? ${bank} : 0.);
    vec2 face=vec2(vPlace.x+vPlace.z,height);
    float drip=fbm2(face*vec2(14.,1.2));
    float rim=height+.29*drip+.17*silt+.18*variegation;
    float replaster=smoothstep(.63,.69,.7*variegation+.18*drip+.12*silt);
    float flake=1.-smoothstep(.28,.35,.62*variegation+.38*silt+.1*grit);
    float stain=(1.-smoothstep(.57,1.04,rim))+.46*smoothstep(.72,.91,drip);
    vec3 coat=mix(diffuseColor.rgb,lit_(vec3(.656,.487,.31)),flake*.75);
    diffuseColor.rgb=coat*(1.+.19*replaster-.36*stain+.12*grit);
    skin_.relief+=.005*replaster-.009*flake+.004*drip;
  }else if(vStuff.y==${finish.stone}.){
    float pit=smoothstep(.64,.81,noise2(soilUV*47.)+.22*grit)*distinct(.069,px_);
    diffuseColor.rgb*=1.+.37*(variegation-.5)+.52*(silt-.5)-.38*pit;
    skin_.relief=.011*variegation+.004*silt-.0025*pit;
  }else if(vStuff.y==${finish.post}.){
    vec2 logUV=vec2(vPlace.x+vPlace.z,vPlace.y);
    logUV.x+=.013*noise2(logUV*vec2(8.,3.));
    float fibers=noise2(logUV*vec2(143.,3.));
    float split=1.-smoothstep(.11,.27,fibers);
    float ring=noise2(logUV*vec2(56.,1.6));
    diffuseColor.rgb=lit_(vTint*(.71+.35*ring+.25*fibers-.17*split));
    skin_.relief=.002*(fibers-split);
  }else if(int(vStuff.x)==${stuffs.indexOf("cloth")}){
    float weave=noise2(vGrain*vec2(215.,95.))-.5;
    diffuseColor.rgb=lit_(vTint)*(.94+.31*weave*distinct(.017,px_)+.19*grit);
    skin_.relief=.0009*weave;
  }else if(vStuff.x<1.5){
    if(vStuff.y==${finish.quay}.){
      float wet=1.-smoothstep(.11,.51,vPlace.y+.29*(silt-.5)+.23*(variegation-.5));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.23,.37,.29),wet);
      skin_.gloss+=wet*.39;
    }
    float seam=1.-smoothstep(.0,.32,skin_.relief*46.+.21);
    float moss=smoothstep(.56,.88,silt*.47+.53*variegation)*smoothstep(.05,.98,1.-vRise);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.49,.68,.37),moss)*(1.-.29*seam);
  }
  skin_.relief+=.005*silt+.0012*grit+.004*pebbles;
  `,
			);
	};
	return mat;
}
function woven() {
	const mat = new MeshStandardMaterial({ side: DoubleSide, roughness: 0.98 });
	mat.onBeforeCompile = (s) => {
		const attrs = "varying vec2 grain; varying vec3 straw;\n";
		s.vertexShader =
			attrs +
			"attribute vec2 aGrain;attribute vec3 aTint;\n" +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\ngrain=aGrain;straw=aTint;",
			);
		s.fragmentShader =
			attrs +
			groundNoise +
			s.fragmentShader.replace(
				"#include <color_fragment>",
				`
 vec2 p=grain;
 float m=abs(dFdx(p.x))+abs(dFdy(p.x));
 p.x+=.019*noise2(p*vec2(5.,1.6));
 float stem=(noise2(p*vec2(143.,2.))-.5)*(1.-smoothstep(.006,.025,m));
 float bunch=noise2(p*vec2(15.,1.7))-.5;
 float strands=(noise2(p*vec2(59.,2.))-.5)*(1.-smoothstep(.013,.05,m));
 float grainLight=.955+.7*stem+.32*bunch+.43*strands+.35*(fbm2(p*3.)-.5);
 diffuseColor.rgb=sRGBTransferEOTF(vec4(straw*grainLight,1.)).rgb;
 `,
			);
	};
	return mat;
}
// Sample in the object's own coordinates so the grain follows the rotated hull and mill.
function painted(name: keyof Stock) {
	const mat = new MeshStandardMaterial({ side: DoubleSide, roughness: 0.87 });
	mat.customProgramCacheKey = () => "americas-" + name;
	const paintByModel = {
		acalli: `float fibre=noise2(vec2((p.x+p.y)*165.+2.*fbm2(uv*4.),p.z*2.));
 paint*=.72+.4*fibre+.13*noise2(vec2((p.x+p.y)*68.,p.z*4.));
 paint*=mix(vec3(.49,.59,.54),vec3(1.),smoothstep(.08,.21,p.y+.021*grain));`,
		metate: `if(p.y>.41){
  float flour=(1.-smoothstep(.07,.171,length(p.xz*vec2(.69,1.))+.059*grain))*smoothstep(.485,.504,p.y);
  paint=mix(paint,vec3(.91,.759,.482),flour*.58);
  paint*=.89+.32*grain+.21*noise2(uv*61.);
 }else paint*=.82+.31*noise2(vec2((p.x+p.z)*124.,p.y*3.));`,
		urpu: `float stripe=noise2(vec2(length(p.xz)*67.,p.y*177.));
 paint*=.91+.14*stripe+.1*grain;
 paint*=.68+.32*smoothstep(.06,.24,p.y+.035*grain);`,
		maizeBasket: `paint*=.84+.14*noise2(uv*82.)+.17*noise2(vec2((p.x+p.z)*137.,p.y*26.));`,
	};
	mat.onBeforeCompile = (s) => {
		const attrs = "varying vec3 fired; varying vec3 localPlace;\n";
		s.vertexShader =
			attrs +
			"attribute vec4 aPaint;\n" +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\nfired=aPaint.rgb;localPlace=position;",
			);
		s.fragmentShader =
			attrs +
			groundNoise +
			s.fragmentShader.replace(
				"#include <color_fragment>",
				`
 vec3 p=localPlace;
 vec2 uv=p.xz+p.y*vec2(.77,.53);
 float grain=(noise2(uv*171.)-.5)*(1.-smoothstep(.003,.013,length(fwidth(uv))));
 vec3 paint=fired*(.897+.205*fbm2(uv*9.)+.19*grain);
 ${paintByModel[name]}
 diffuseColor.rgb=sRGBTransferEOTF(vec4(paint,1.)).rgb;`,
			);
	};
	return mat;
}
function lake(reflection?: { value: Texture | null }) {
	const mat = new ShaderMaterial({
		uniforms: {
			mirror: reflection ?? { value: null },
			reflected: { value: !!reflection },
		},
		vertexShader: `varying vec3 bank; varying vec4 clip;
 void main(){bank=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=clip=projectionMatrix*viewMatrix*vec4(bank,1.); }`,
		fragmentShader: `varying vec3 bank;varying vec4 clip;uniform sampler2D mirror;uniform bool reflected;
 ${groundNoise}
 void main(){
 vec2 p=bank.xz;
 float ripples=noise2(p*vec2(3.,18.))+.36*noise2(p*vec2(5.,66.))-.68;
 vec2 uv=clip.xy/clip.w*.5+.5;
 vec3 eye=normalize(cameraPosition-bank);
 vec3 light=reflected? texture2D(mirror,vec2(uv.x,1.-uv.y)+vec2(.004,.015)*ripples).rgb : mix(vec3(.66,.68,.68),vec3(.18,.34,.45),eye.y);
 vec3 pool=mix(vec3(.039,.125,.113),vec3(.084,.203,.188),fbm2(p*.64));
 float fresnel=.25+.62*pow(1.-max(0.,eye.y),3.);
 gl_FragColor=vec4(mix(pool,light,fresnel)+.038*ripples,1.);
 #include <colorspace_fragment>
 }`,
	});
	const m = new Mesh(new PlaneGeometry(188, 164), mat);
	m.rotation.x = -Math.PI / 2;
	m.position.z = 24;
	return m;
}
function goods(
	t: Town,
	stock: Stock,
	mat: Record<keyof Stock, MeshStandardMaterial>,
) {
	const group = new Group();
	for (const items of Map.groupBy(
		t.props,
		(o) => o.name + Math.floor(o.x / 12) + "/" + Math.floor(o.z / 12),
	).values()) {
		const a = items[0]!,
			lod = new LOD();
		lod.position.set(a.x, a.y, a.z);
		for (const [i, level] of distances.entries()) {
			const m = new InstancedMesh(
				stock[a.name][level],
				mat[a.name],
				items.length,
			);
			items.forEach(({ x, y, z, turn }, j) =>
				m.setMatrixAt(
					j,
					new Matrix4()
						.makeRotationY(turn)
						.setPosition(x - a.x, y - a.y, z - a.z),
				),
			);
			m.castShadow = m.receiveShadow = true;
			lod.addLevel(m, [0, 12, 30][i]!, 0.06);
		}
		group.add(lod);
	}
	return group;
}
function walls(
	b: Batch,
	surface: MeshStandardMaterial,
	roof: MeshStandardMaterial,
	cast: boolean,
) {
	const part = new Group();
	for (const [shape, mat] of [
		[b.shape, surface],
		[b.thatch, roof],
	] as const)
		if (shape.index.length) {
			const m = new Mesh(geometry(shape), mat);
			m.receiveShadow = true;
			m.castShadow = cast;
			part.add(m);
		}
	return part;
}

/** One wing, including its furnishings and the separately shaded thatch. */
export function createAmericasHouse(plan: Town, court: number, index: number) {
	const house = americasHouse(plan, court, index);
	const surface = weathered(),
		roof = woven();
	const part = walls(house, surface, roof, true);
	const group = atFront(part, house.front);
	return {
		group,
		dispose() {
			group.removeFromParent();
			part.removeFromParent();
			for (const child of part.children)
				if (child instanceof Mesh) child.geometry.dispose();
			surface.dispose();
			roof.dispose();
		},
	};
}

export async function createAmericasTown(
	first: Town,
	models?: Stock,
	reflection?: { value: Texture | null },
) {
	const stock = models ?? (await loadAmericasModels()),
		trees = createPlants();
	const group = new Group(),
		wearData = new Uint8Array(resolution * resolution * 4),
		wear = new DataTexture(wearData, resolution, resolution),
		surface = weathered(wear),
		roof = woven(),
		goodsMat = {
			acalli: painted("acalli"),
			metate: painted("metate"),
			urpu: painted("urpu"),
			maizeBasket: painted("maizeBasket"),
		};
	wear.minFilter = wear.magFilter = LinearFilter;
	const leaves = landmarkMaterial();
	leaves.side = DoubleSide;
	const lakeMesh = lake(reflection);
	const crop = new Map<string, ReturnType<typeof geometry>>();
	const parts = new Map<string, Group>();
	const clear = (name: string) => {
		const part = parts.get(name);
		if (!part) return;
		part.removeFromParent();
		part.traverse((o) => {
			if (o instanceof InstancedMesh) o.dispose();
			else if (o instanceof Mesh) o.geometry.dispose();
		});
		parts.delete(name);
	};
	let previous: Town | undefined;
	let visible = true;
	function update(t: Town) {
		groundWear(t, wearData);
		wear.needsUpdate = true;
		const same = previous?.values.site === t.values.site;
		const keep = new Set<string>();
		function put(name: string, part: Group) {
			clear(name);
			part.name = name;
			parts.set(name, part);
			group.add(part);
			keep.add(name);
		}
		function add(name: string, b: Batch) {
			put(name, walls(b, surface, roof, name !== "ridges"));
		}
		if (t.values.site === "mexica") group.add(lakeMesh);
		else lakeMesh.removeFromParent();
		add("ground", terrain(t));
		if (previous?.seed === t.seed && same) keep.add("ridges");
		else add("ridges", ridges(t));
		for (const c of t.courts) {
			const name = "house" + c.id;
			if (
				same &&
				t.seed === previous?.seed &&
				JSON.stringify(c) === JSON.stringify(previous.courts[c.id]) &&
				!(
					t.values.site === "ceren" &&
					previous.values.site === "ceren" &&
					t.values.eave !== previous.values.eave
				)
			)
				keep.add(name);
			else add(name, homes(t, c));
		}
		const plants = trees.planted(t.trees);
		for (const [name, items] of Object.entries(planting(t)) as [
			string,
			Plant[],
		][]) {
			if (!items.length) continue;
			if (!crop.has(name)) crop.set(name, geometry(foliage(name)));
			const mesh = new InstancedMesh(crop.get(name)!, leaves, items.length);
			const m = new Matrix4();
			items.forEach(({ x, y, z, size, turn }, i) => {
				m.makeScale(size, size, size).multiply(
					new Matrix4().makeRotationY(turn),
				);
				mesh.setMatrixAt(i, m.setPosition(x, y, z));
			});
			mesh.castShadow = mesh.receiveShadow = true;
			plants.add(mesh);
		}
		put("plants", plants);
		const objects = goods(t, stock, goodsMat);
		if (t.values.site === "mexica") {
			const rope = new Mesh(geometry(moorings()), surface);
			rope.castShadow = rope.receiveShadow = true;
			objects.add(rope);
		}
		objects.visible = visible;
		put("goods", objects);
		for (const name of parts.keys()) if (!keep.has(name)) clear(name);
		previous = t;
	}
	update(first);
	return {
		group,
		get water() {
			return lakeMesh.parent ? lakeMesh : undefined;
		},
		update,
		showProps(show: boolean) {
			visible = show;
			parts.get("goods")!.visible = show;
		},
		dispose() {
			for (const name of parts.keys()) clear(name);
			group.clear();
			trees.dispose();
			for (const item of [
				wear,
				surface,
				roof,
				...Object.values(goodsMat),
				leaves,
				lakeMesh.geometry,
				lakeMesh.material,
				...crop.values(),
			])
				item.dispose();
			if (!models)
				for (const obj of Object.values(stock))
					for (const d of distances) obj[d].dispose();
		},
	};
}
