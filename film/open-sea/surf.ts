import * as T from "three";

// Horizontal distance from the exposed shore, including the edges of the
// glacier. Read the very same vertices that reach the screen.
function shoal(g: T.Group) {
	const beds = g.children.flatMap((o) =>
		o instanceof T.Mesh &&
		o.geometry instanceof T.PlaneGeometry &&
		o.material instanceof T.MeshLambertMaterial
			? [o.geometry]
			: [],
	);
	if (!beds.length) return;
	const width = Math.max(...beds.map((a) => a.parameters.width)) + 3;
	const depth = Math.max(...beds.map((a) => a.parameters.height)) + 3;
	const cols = width > 60 ? 512 : 288;
	const rows = Math.round((cols * depth) / width);
	const range = new Float32Array(rows * cols).fill(5);
	for (const geom of beds) {
		const {
			width: w,
			height: h,
			widthSegments: n,
			heightSegments: m,
		} = geom.parameters;
		const p = geom.getAttribute("position");
		for (let j = 0; j < rows; j++) {
			const v = ((((j + 0.5) / rows - 0.5) * depth) / h + 0.5) * m;
			if (v < 0 || v > m) continue;
			for (let i = 0; i < cols; i++) {
				const u = ((((i + 0.5) / cols - 0.5) * width) / w + 0.5) * n;
				if (u < 0 || u > n) continue;
				if (p.getY(Math.round(u) + (n + 1) * Math.round(v)) > -0.05)
					range[j * cols + i] = 0;
			}
		}
	}
	const cell = width / cols,
		diagonal = cell * Math.SQRT2;
	for (const s of [1, -1])
		for (let y = 1; y < rows - 1; y++)
			for (let x = 1; x < cols - 1; x++) {
				const p = s > 0 ? y * cols + x : (rows - y - 1) * cols + (cols - x - 1);
				const q = p - s * cols;
				range[p] = Math.min(
					range[p]!,
					range[q]! + cell,
					range[p - s]! + cell,
					range[q - 1]! + diagonal,
					range[q + 1]! + diagonal,
				);
			}
	const map = new T.DataTexture(
		Uint8Array.from(range, (v) => Math.round(v * 51)),
		cols,
		rows,
		T.RedFormat,
	);
	map.minFilter = map.magFilter = T.LinearFilter;
	map.needsUpdate = true;
	return { map, group: g, width, depth };
}
export const spray = `
// Invert the station and plank profile of the knarr. At the waterline
// the cargo floor is below sea level. Clip waves only inside the planking.
uniform mat4 keel[2];
uniform vec3 sailing;
uniform int vessels;
uniform bool rowing;
uniform mat4 skiff;
float waterline(vec3 p){
 float t=abs(p.z)/7.6;
 if(t>1.2)return 5.;
 float floorAt=.13+1.8*pow(t,5.);
 float rim=2.26+1.18*pow(t,3.8)*(1.-.08*p.z/7.6);
 float level=pow(clamp((p.y+1.-floorAt)/max(.1,rim-floorAt),0.,1.),1./1.52);
 float halfBeam=.047+2.353*(1.-pow(t,2.72));
 float radius=.043+(halfBeam-.043)*sin(level*1.45)/sin(1.45);
 return max(abs(p.x)-radius,(t-.845)*6.);
}
// The wake lies on the displaced water, beginning at the bow. Split
// each side into broken streaks and let the stern wash fill in behind.
vec3 wake(vec3 water,vec2 p,float wave,float speed){
 float aft=p.y+6.;
 if(speed==0.||aft<0.||aft>25.||abs(p.x)>9.)return water;
 float wash=smoothstep(0.,2.,aft)*(1.-smoothstep(7.,25.,aft));
 vec2 q=vec2(p.x,p.y-2.2*second);
 float froth=mist(q*vec2(2.,.68));
 float side=abs(p.x)-.53-.29*aft+(wave-.5)*.86;
 float fan=1.-smoothstep(.04,.31+.069*aft,abs(side));
 float trail=smoothstep(10.,15.,aft)*(1.-smoothstep(.25,2.7,abs(p.x)));
 float bubbles=smoothstep(.27,.82,froth+.69*(wave-.5));
 return mix(water,horizon*.98,wash*bubbles*(.85*fan+.53*trail));
}
vec3 beside(vec3 water,vec3 place,float wave){
 if(rowing){
    vec3 p=(skiff*vec4(place,1.)).xyz;
    float t=.5-p.z/3.6;
    float aft=clamp((.45-t)/.45,0.,1.), fore=clamp((t-.45)/.55,0.,1.);
    float k=.144*aft*aft*aft+.243*fore*fore*fore;
    float h=clamp((p.y+.18-k)/(.52+.1*aft*aft+.2*fore*fore-k),0.,1.);
    float full=1.-.45*pow(aft,2.2)-.98*pow(fore,2.4);
    float rib=h<.192?.84*pow(h/.192,.645):.86+.14*(h-.192)/.808;
    float d=max(abs(p.x)-.65*full*rib,3.6*max(.057-t,t-.922));
    if(d<-.03)discard;
    water*=mix(.43,1.,smoothstep(.0,.49,d));
    water=wake(water,p.xz*3.8,wave,sailing.z);
 }

 for(int i=0;i<2;i++){
  if(i>=vessels)break;
  vec3 p=(keel[i]*vec4(place,1.)).xyz;
  float d=waterline(p);
  // Only the hold and its two sloping ends sit below the waterline.
  if(abs(p.z)<2.55 && d<-.043)discard;
  water*=mix(.37,1.,smoothstep(.0,1.42,d));
  water=wake(water,p.xz,wave,sailing[i]);
  water+=vec3(.33,.47,.48)*(1.-smoothstep(.02,.47,d))*smoothstep(.32,.82,wave);
 }
 return water;
}
uniform mat4 offing;
uniform vec2 extent;
uniform sampler2D shore;
vec3 breakWave(vec3 water,vec3 place,vec3 sky,float wave,float t){
 if(extent.x<.1)return water;
 vec2 q=(offing*vec4(place,1.)).xz/extent+.5;
 if(any(greaterThan(abs(q-.5),vec2(.5))))return water;
 float gap=texture2D(shore,q).r*5.;
 if(gap>1.5)return water;
 float fringe=mist(3.3*place.xz+vec2(.25,-.7)*t);
 float surge=sin(t*2.4+gap*3.7+fringe*2.9);
 float fan=(1.-smoothstep(.02,1.23,gap))*(.78+.22*surge);
 float white=smoothstep(.8,1.37,fan+.54*wave+.39*(fringe-.5));
 vec3 c=mix(water,vec3(.054,.272,.262),fan*.36);
 return mix(c,sky*1.26,white*fan);
}`;
export function tide() {
	const sailing = { value: new T.Vector3() };
	const skiff = { value: new T.Matrix4() },
		rowing = { value: false };
	const keel = { value: [new T.Matrix4(), new T.Matrix4()] },
		vessels = { value: 0 };
	const extent = { value: new T.Vector2() };
	const offing = { value: new T.Matrix4() };
	const shore: { value: T.Texture | null } = { value: null };
	const cache = new Map<T.Group, ReturnType<typeof shoal>>();
	return {
		uniforms: { extent, offing, shore, keel, vessels, skiff, rowing, sailing },
		hulls(boats: T.Group[], dinghy: T.Group) {
			rowing.value = dinghy.visible;
			if (rowing.value) {
				sailing.value.z = dinghy.userData.sailing ? 1 : 0;
				dinghy.updateMatrix();
				skiff.value.copy(dinghy.matrix).invert();
			}
			vessels.value = 0;
			for (const boat of boats) {
				if (!boat.visible) continue;
				boat.updateMatrix();
				sailing.value.setComponent(
					vessels.value,
					boat.userData.sailing ? 1 : 0,
				);
				keel.value[vessels.value++]!.copy(boat.matrix).invert();
			}
		},
		follow(groups: T.Group[]) {
			extent.value.set(0, 0);
			shore.value = null;
			for (const g of groups) {
				if (!g.visible) continue;
				if (!cache.has(g)) cache.set(g, shoal(g));
				const map = cache.get(g);
				if (!map) continue;
				g.updateMatrix();
				offing.value.copy(g.matrix).invert();
				extent.value.set(map.width, map.depth);
				shore.value = map.map;
				break;
			}
		},
		dispose() {
			for (const a of cache.values()) a?.map.dispose();
		},
	};
}
