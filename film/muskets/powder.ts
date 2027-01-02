/** Flashes, lingering drifting powder and dirt thrown up between the files. */
import * as T from "three";
import { randomOf } from "../../src/algorithms/random";
import { at, type Score, type Shot, type Soldier } from "./orders";
export function powder(
	score: Score,
	soldiers: Soldier[],
	shots: Shot[],
	muzzles: T.Vector3[],
	seed: number,
) {
	const random = randomOf(seed, 398);
	const data: number[] = [];
	function puff(
		pos: T.Vector3,
		time: number,
		kind: number,
		life: number,
		extent: number,
		kick: number,
		lift: number,
	) {
		data.push(
			pos.x,
			pos.y,
			pos.z,
			time,
			kind,
			life,
			extent,
			random() * 99,
			kick,
			lift,
			(random() - 0.5) * 1.45,
			random() - 0.5,
		);
	}
	shots.forEach(({ time, i, victim }, n) => {
		const p = soldiers[i]!,
			g = score.units[p.unit]!,
			origin = muzzles[n]!;
		const s = g.facing;
		puff(origin, time, 0, 0.084, 0.42, s, 0);
		for (let k = 0; k < 5; k++) {
			const spread = 0.49 + random() * 0.73;
			puff(
				origin,
				time + 0.013 + 0.016 * k,
				1,
				3.35 + random() * 3.1,
				2.26 * spread,
				(0.4 + 0.47 * k) * s,
				0.39 + random() * 0.8,
			);
		}
		if (victim === undefined && random() > 0.47) {
			const foe = score.units[1 - p.unit]!;
			const opposite = soldiers.find(
				(f) => f.unit !== p.unit && f.file === p.file && !f.rank,
			);
			const mark = opposite ? at(foe, opposite, time + 0.163) : undefined;
			puff(
				new T.Vector3(
					(mark?.x ?? foe.at[0]) - s * (1 + random() * 3.75),
					0.042,
					mark?.z ?? foe.at[1] - foe.spacing * p.file,
				),
				time + 0.163,
				2,
				1.32,
				1.54,
				0.28 * s,
				0.73,
			);
		}
	});
	for (const p of soldiers) {
		const g = score.units[p.unit]!;
		if (p.fall !== undefined) {
			const a = at(g, p, p.fall + 0.64);
			for (let k = 0; k < 6; k++)
				puff(
					new T.Vector3(a.x + random() - 0.55, 0.04, a.z + random() - 0.57),
					p.fall + 0.62 + 0.23 * random(),
					2,
					1.11,
					1.13,
					0,
					0.31,
				);
		}
		if (p.sprint || g.withdraw) {
			const begin = p.sprint?.begin ?? g.withdraw![0];
			const end = Math.min(
				score.duration,
				p.fight?.path[0]?.[0] ?? Infinity,
				p.fall ?? Infinity,
				p.sprint?.victim !== undefined ? p.sprint.impact : Infinity,
			);
			for (let t = begin + 0.26 + p.phase * 0.23; t < end; t += 0.491) {
				if (random() > 0.49) continue;
				const pt = at(g, p, t);
				puff(
					new T.Vector3(pt.x, 0.03, pt.z),
					t,
					2,
					0.81 + 0.65 * random(),
					1.38,
					-Math.sin(pt.yaw) * 0.46,
					0.35,
				);
			}
		}
		for (const move of [g.approach, g.advance])
			if (move) {
				const [a, b] = move;
				for (
					let t = a + p.phase * 0.4;
					t < Math.min(p.fall ?? Infinity, b);
					t += 0.526
				) {
					if (random() > 0.42) continue;
					const pt = at(g, p, t);
					puff(
						new T.Vector3(pt.x, 0.023, pt.z),
						t,
						2,
						0.75 + random() * 0.45,
						1.12,
						-g.facing * 0.32,
						0.23,
					);
				}
			}
	}
	const g = new T.InstancedBufferGeometry(),
		plane = new T.PlaneGeometry();
	g.index = plane.index;
	g.setAttribute("position", plane.attributes.position!);
	const rows = new T.InstancedInterleavedBuffer(new Float32Array(data), 12);
	for (const [i, name] of ["origin", "kind", "speed"].entries())
		g.setAttribute(name, new T.InterleavedBufferAttribute(rows, 4, i * 4));
	g.instanceCount = data.length / 12;
	const clock = { value: 0 };
	const material = new T.ShaderMaterial({
		uniforms: { clock, wind: { value: new T.Vector2(...score.wind) } },
		depthWrite: false,
		transparent: true,
		vertexShader: `uniform float clock;uniform vec2 wind;attribute vec4 origin,kind,speed;
 varying vec2 p; varying float opacity,code,seed,age;
 void main(){
  float d=clock-origin.w;age=d/kind.y;code=kind.x;seed=kind.w;
  if(d<0.||age>=1.){gl_Position=vec4(3.,3.,3.,1.);return;}
  float burst=1.-exp(-d*3.8);
  vec3 pos=origin.xyz+vec3(speed.x*burst,d*speed.y*(code<1.5?.44:.91),speed.z*burst*.75);
  pos.xz+=wind*d;
  float size=kind.z*(.094+.54*sqrt(burst)+1.18*age);
  opacity=(1.-smoothstep(.14,1.,age))*smoothstep(0.,.14,d)*(code<1.5?.71:.38);
  if(code<.5){pos=origin.xyz;size=kind.z*(.54+.7*age);opacity=1.-smoothstep(.34,1.,age);}
  vec4 v=modelViewMatrix*vec4(pos,1.);
  if(code<.5){
   vec2 axis=(modelViewMatrix*vec4(speed.x,0.,0.,0.)).xy;
   vec2 dir=normalize(axis+vec2(.00001,0.));
   float run=length(axis);
   v.xy+=size*(dir*(position.x*(.93+1.2*run)+.97*run)+vec2(-dir.y,dir.x)*position.y*.88);
  }else v.xy+=position.xy*size*vec2(1.23,code>1.5?.64:1.);
  gl_Position=projectionMatrix*v;
  float a=seed+speed.w*d;
  p=code<.5?position.xy*2.:mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*2.;
 }`,
		fragmentShader: `varying vec2 p;varying float opacity,code,seed,age;
 float h(vec2 x){return fract(43758.54*sin(dot(x,vec2(127.1,311.7))));}
 float noise(vec2 x){vec2 a=floor(x),u=fract(x);u=u*u*(3.-2.*u);
 return mix(mix(h(a),h(a+vec2(1.,0.)),u.x),mix(h(a+vec2(0.,1.)),h(a+vec2(1.)),u.x),u.y);}
 void main(){
 float r=length(p);if(r>1.)discard;
 vec2 s=p*3.+seed+age*.76;
 float f=noise(s)*.54+noise(s*2.18)*.28+noise(s*4.9)*.13+.05*noise(s*12.);
 float density=1.-smoothstep(.025,1.,r+.75*(.5-f));
 vec3 tone=code>1.5?vec3(.63,.47,.29):mix(vec3(.47,.49,.5),vec3(1.,.98,.89),f);
 if(code<.5){
 float plume=length(vec2(p.x+.17,p.y*(1.25-.65*p.x)));
 density=1.-smoothstep(.13,.94,plume+1.16*(.48-f)+.17*age);
 tone=mix(vec3(1.5,.26,.008),vec3(6.,4.8,2.6),density*density);}
 gl_FragColor=vec4(tone,opacity*density);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
	});
	const object = new T.Mesh(g, material);
	object.frustumCulled = false;
	return {
		object,
		draw(t: number) {
			clock.value = t;
		},
		dispose() {
			object.removeFromParent();
			g.dispose();
			material.dispose();
		},
	};
}
