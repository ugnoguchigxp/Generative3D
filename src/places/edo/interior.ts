import {
	BufferAttribute,
	type BufferGeometry,
	CanvasTexture,
	DoubleSide,
	MeshLambertMaterial,
	Vector4,
} from "three";
import { randomOf } from "../../algorithms/random";
import { stuffs } from "../../algorithms/house/stuffs";
import { lotusPond } from "./lotus";
import { landscapePair } from "./fusuma";
import { screenArt } from "./screens";
import type { Bush } from "../../algorithms/japanese-house/planting";
import type { Plan } from "../../algorithms/japanese-house/plan";

/** Layers of ink on gold paper. One sheet for both the hanging scroll and sliding panels. */
export function landscapePainting(plan: Plan) {
	const { seed, w, tea, audience, temple, office } = plan;
	if (tea || audience) return screenArt(seed, tea);
	if (temple || office) {
		const canvas = document.createElement("canvas");
		canvas.width = 2560;
		canvas.height = 1152;
		const c = canvas.getContext("2d")!,
			roll = randomOf(seed, 98);
		c.fillStyle = "#33241e";
		c.fillRect(0, 0, 1536, 1152);
		c.textAlign = "center";
		c.textBaseline = "middle";
		c.font =
			'bold 263px "YuMincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif';
		if (temple) {
			lotusPond(c, roll);
			c.fillStyle = "#eaba64";
			for (const [j, word] of ["松雲山", "本堂"].entries()) {
				for (let i = 0; i < word.length; i++)
					c.fillText(
						word[i]!,
						512 + ((word.length - 1) * 0.5 - i) * 310,
						186 + j * 384,
					);
			}
		} else {
			c.fillStyle = "#cfa066";
			c.fillRect(1152, 0, 384, 1152);
			for (let j = 0; j < 318; j++) {
				c.fillStyle = roll() > 0.4 ? "#69361c15" : "#f4deaa1f";
				c.fillRect(1152 + roll() * 384, 0, roll() * 6, 1152);
			}
			c.fillStyle = "#31231d";
			for (const [i, letter] of [..."詰所"].entries())
				c.fillText(letter, 1344, 365 + i * 394);
			// Six shelf labels below the office plaque, written from the right.
			c.save();
			c.font =
				'bold 34px "YuMincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif';
			["願書留", "訴状留", "触書留", "町絵図", "覚書", "書付留"].forEach(
				(label, i) => {
					const x = 1152 + (i % 2) * 192,
						y = 924 + Math.floor(i / 2) * 75;
					c.fillStyle = i % 3 === 1 ? "#d6c59a" : "#e8d5af";
					c.fillRect(x, y, 192, 75);
					c.lineWidth = 2;
					c.strokeStyle = "#8b5d3f";
					c.strokeRect(x + 10, y + 9, 172, 57);
					c.fillStyle = "#362920";
					c.fillText([...label].reverse().join(" "), x + 96, y + 37);
				},
			);
			c.restore();
			// A prop petition concerning a shared well. Keep the writing aligned with the binding.
			c.fillStyle = "#e7d9ba";
			c.fillRect(1536, 0, 1024, 1152);
			c.fillStyle = "#322e24";
			c.font =
				'46px "YuMincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif';
			const lines = [
				"乍恐以書付奉願上候",
				"一　町内共同之井戸之儀",
				"年来相用来候處此度",
				"井筒相損候ニ付町内",
				"申合修覆仕度奉存候",
				"右ニ付絵図面相添",
				"奉願上候　以上",
				"　　卯年三月",
				"　　　家主　　清兵衛",
				"　　　同　　　惣吉",
				"　　　町名主　久右衛門",
				"御奉行所様",
			];
			lines.forEach((line, j) => {
				for (const [i, letter] of [...line].entries()) {
					c.save();
					c.translate(
						2461 - j * 74 - (j >= 6 ? 24 : 0) + roll() * 6,
						(j === 11 ? 735 : j >= 7 ? 214 : 71) + i * 62,
					);
					c.rotate((roll() - 0.5) * 0.13);
					c.scale(1, 1.16);
					c.fillText(letter, 0, 0);
					c.restore();
				}
			});
			for (const j of [8, 9, 10]) {
				c.save();
				c.translate(2432 - 74 * j, 1006);
				c.rotate(j * 0.38);
				c.strokeStyle = "#a2472e";
				c.lineWidth = 5;
				c.beginPath();
				c.ellipse(0, 0, 29, 42, 0, 0, Math.PI * 2);
				c.stroke();
				for (let i = -17; i <= 17; i += 8)
					c.strokeRect(i, -23 + roll() * 12, 4, 28 + roll() * 16);
				c.restore();
			}
			c.fillStyle = "#63452948";
			c.fillRect(2045, 0, 6, 1152);
			const bg = c.createLinearGradient(0, 0, 0, 1100);
			bg.addColorStop(0, "#d3c3a3");
			bg.addColorStop(0.53, "#e5d7b6");
			bg.addColorStop(1, "#abb09b");
			c.fillStyle = bg;
			c.fillRect(0, 0, 1150, 1152);
			for (let i = 0; i < 5; i++) {
				c.beginPath();
				c.moveTo(0, 1160);
				for (let j = 0; j <= 1160; j += 4)
					c.lineTo(
						j,
						546 +
							i * 136 +
							Math.sin(i + j * 0.006) * 114 +
							Math.cos(i * 3 + j * 0.022) * 29 +
							roll() * 9,
					);
				c.lineTo(1160, 1160);
				c.fillStyle = ["#999885", "#a5a391", "#7c877f", "#919689", "#58685e"][
					i
				]!;
				c.fill();
				for (let k = 0; k < 170; k++) {
					c.fillStyle = "#ebe4ca14";
					c.fillRect(
						roll() * 1201 - 407,
						593 + i * 128 + roll() * 157,
						roll() * 600,
						roll() * 10,
					);
				}
			}
		}
		const map = new CanvasTexture(canvas);
		map.anisotropy = 8;
		return map;
	}
	const canvas = document.createElement("canvas");
	canvas.width = 2560;
	canvas.height = 1024;
	const c = canvas.getContext("2d")!;
	landscapePair(c, plan);
	c.translate(2048, 0);
	c.beginPath();
	c.rect(0, 0, 512, 1024);
	c.clip();
	const roll = randomOf(seed, 104);
	const sky = c.createLinearGradient(0, 0, 0, 1024);
	sky.addColorStop(0, "#ccb37a");
	sky.addColorStop(0.55, "#ebe1bc");
	sky.addColorStop(1, "#b1a881");
	c.fillStyle = sky;
	c.fillRect(0, 0, 512, 1024);
	c.fillStyle = "#b35836";
	c.beginPath();
	c.ellipse(333, 257, (52 * 0.96) / w, 52, 0, 0, 6.284);
	c.fill();
	for (let k = 0; k < 5; k++) {
		const base = 343 + k * 101;
		const g = c.createLinearGradient(0, base - 60, 0, base + 136);
		g.addColorStop(
			0,
			["#a59c7e", "#777e72", "#5d7169", "#425d56", "#3a4740"][k]!,
		);
		g.addColorStop(1, "#ddcfaa");
		c.fillStyle = g;
		c.beginPath();
		c.moveTo(0, base + 139);
		let noise = 0;
		for (let i = 0; i <= 512; i++) {
			noise = noise * 0.92 + roll() * 6 - 3;
			c.lineTo(
				i,
				base +
					Math.sin(i * 0.011 + k * 7.9) * 55 +
					19 * Math.cos(i * 0.026 + k * 4) +
					noise,
			);
		}
		c.lineTo(512, base + 139);
		c.fill();
	}
	function twig(x: number, y: number, a: number, len: number, level: number) {
		const end = x + Math.cos(a) * len,
			top = y + Math.sin(a) * len;
		c.lineWidth = level ** 1.95 * 0.83;
		c.strokeStyle = "#332e24";
		c.beginPath();
		c.moveTo(x, y);
		c.quadraticCurveTo(x + 0.66 * (end - x), y + 0.39 * (top - y), end, top);
		c.stroke();
		if (level > 1) {
			twig(end, top, a - 0.97 + roll() * 0.65, len * 0.71, level - 1);
			twig(end, top, a + 0.32 + roll() * 0.63, len * 0.85, level - 1);
		} else {
			for (let k = 0; k < 85; k++) {
				c.fillStyle = roll() > 0.53 ? "#293c31a3" : "#485238b4";
				c.beginPath();
				c.ellipse(
					end + roll() * 83 - 41,
					top + roll() * 26 - 17,
					2 + roll() * 8,
					1 + roll() * 3,
					roll() - 0.65,
					0,
					6.284,
				);
				c.fill();
			}
		}
	}
	twig(-22, 967, -0.85, 164, 6);
	twig(521, 873, -2.21, 104, 5);
	c.fillStyle = "#8c3623";
	c.fillRect(423, 904, 26, 39);
	c.fillStyle = "#cfb783";
	for (let i = 0; i < 10; i++)
		c.fillRect(
			425 + Math.floor(roll() * 18),
			907 + Math.floor(roll() * 31),
			3,
			5,
		);
	const map = new CanvasTexture(canvas);
	map.anisotropy = 4;
	return map;
}

/** A root darkens the ground around it even when the entire bed is already in shade. */
export function rootShade(bushes: Bush[]) {
	const canvas = document.createElement("canvas");
	const px = 16;
	canvas.width = canvas.height = 64 * px;
	const c = canvas.getContext("2d")!;
	c.fillStyle = "black";
	c.fillRect(0, 0, canvas.width, canvas.height);
	c.translate(32 * px, 32 * px);
	c.scale(px, -px);
	for (const {
		at: [x, , z],
		size,
	} of bushes) {
		const r = 0.68 * (size[0] + size[2]);
		const shade = c.createRadialGradient(x, z, 0, x, z, r);
		shade.addColorStop(0, "#ffffffed");
		shade.addColorStop(0.45, "#ffffff99");
		shade.addColorStop(1, "#ffffff00");
		c.fillStyle = shade;
		c.fillRect(x - r, z - r, 2 * r, 2 * r);
	}
	return new CanvasTexture(canvas);
}

/** Four distances to the ends and sides of a cut board. Do not soften the
 * internal triangle diagonal, the edge of a mural, or seams on turned timber. */
export function boardEdges(g: BufferGeometry) {
	const p = g.getAttribute("position"),
		grain = g.getAttribute("aGrain"),
		look = g.getAttribute("aLook"),
		index = g.index!;
	const out = new Float32Array(p.count * 4);
	const types = new Set([
		stuffs.indexOf("planks"),
		stuffs.indexOf("paint"),
		stuffs.indexOf("timber"),
		stuffs.indexOf("siding"),
		stuffs.indexOf("iron"),
	]);
	for (let i = 0; i + 5 < index.count; i += 3) {
		const k = index.getX(i);
		if (
			index.getX(i + 1) !== k + 1 ||
			index.getX(i + 2) !== k + 2 ||
			index.getX(i + 3) !== k ||
			index.getX(i + 4) !== k + 2 ||
			index.getX(i + 5) !== k + 3
		)
			continue;
		i += 3;
		if (
			!types.has(Math.round(255 * look.getX(k))) ||
			Math.round(255 * look.getY(k)) === 232
		)
			continue;
		const x = grain.getX(k),
			y = grain.getY(k),
			u = grain.getX(k + 2),
			v = grain.getY(k + 2);
		const width = Math.abs(x - u),
			height = Math.abs(y - v);
		if (Math.min(width, height) < 0.011) continue;
		for (let j = k; j < k + 4; j++) {
			const a = Math.abs(x - grain.getX(j)),
				b = Math.abs(y - grain.getY(j));
			out.set([a, b, width - a, height - b], 4 * j);
		}
	}
	g.setAttribute("aEdges", new BufferAttribute(out, 4));
}
const shared =
	"varying vec4 vEdges;varying vec2 vCourse; varying vec3 vHue, vSkin, vPlace;\n";
const pattern = /* glsl */ `
uniform sampler2D scroll,roots;
uniform vec4 rooms,aperture;
uniform float evening;
uniform float opened, ceiling;
float hsh(vec2 p){
 vec3 t=fract(p.xyx*vec3(.1137,.1217,.1033));
 t+=dot(t,t.yzx+19.19);
 return fract((t.x+t.y)*t.z);
}
float fleck(vec2 p){
 vec2 i=floor(p), a=fract(p); a=a*a*(3.-2.*a);
 return mix(mix(hsh(i),hsh(i+vec2(1,0)),a.x),mix(hsh(i+vec2(0,1)),hsh(i+1.),a.x),a.y);
}
float repeatLine(float u){
 float m=fwidth(u);
 return cos(6.28318*u)*(1.-smoothstep(.17,.7,m));
}
vec3 surface(int id,int tag,vec2 uv){
 vec3 c=vHue;
 float dust=hsh(floor(uv*845.));
 float mottle=fleck(uv*5.);
 if(id==${stuffs.indexOf("timber")}||id==${stuffs.indexOf("siding")}||id==${stuffs.indexOf("planks")}){
  vec2 u=(tag==237?uv.yx:uv)+vec2(0.,float(tag));
  float wave=fleck(u*vec2(1.71,4.8));
  vec2 knot=vec2(.69,3.1)*(fract(u*vec2(.82,2.)+vec2(float(tag)*.48,.379))-.5);
  float dist=dot(knot,knot);
  float whorl=exp(-dist*72.)*smoothstep(.43,.97,wave);
  float v=u.y+.015*wave+.0027*fleck(u*vec2(3.,26.))+.081*knot.y*whorl;
  v+=.0014*fleck(vec2(u.x*6.,v*121.));
  float bands=fleck(vec2(u.x*1.8,v*72.));
  float p=repeatLine(v*94.+bands*.34);
  c*=.697+.295*bands+.083*p+.177*fleck(vec2(u.x*9.,v*303.))+.081*(dust-.5)+.18*wave;
  c*=1.-whorl*(.295+.14*repeatLine(dist*137.));
  c*=mix(vec3(.847,.856,.91),vec3(1.12,1.11,1.05),fleck(vec2(u.x*.72,v*11.)));
  c*=.92+.09*smoothstep(0.,.51,vPlace.y);
  if(id!=${stuffs.indexOf("timber")})c*=.76+.24*smoothstep(0.,.055,fract(uv.y*6.));
 }else if(id==${stuffs.indexOf("cloth")}){
  float thread=repeatLine(uv.x*329.)+repeatLine(uv.y*393.);
  if(tag==201){
    float row=floor(uv.x*215.);
    float strand=.053*repeatLine(uv.y*45.+.5*mod(row,2.));
    float warp=repeatLine(uv.x*215.+fleck(vec2(uv.x*16.,uv.y*3.))*.29);
    c*=.886+.128*mottle+.138*warp+strand+.079*thread+.073*fleck(uv*vec2(173.,2.4));
  }
  if(tag==202||tag==203){
   vec2 p=uv*(tag==202?67.:16.);
   float jewel=abs(fract(p.x+p.y)-.5)+abs(fract(p.x-p.y)-.5);
   float edge=1.-smoothstep(.042,.07+min(.27,fwidth(p.y)),abs(jewel-.43));
   c=mix(c,vec3(.88,.739,.46),.53*edge);
  }
  if(tag==205){
   vec2 q=uv-vec2(.35,.297);
   float a=atan(q.y,q.x),r=length(q);
   float petals=abs(r-.087-.035*cos(a*5.));
   if(abs(r-.16)<.011||petals<.015||r<.023||abs(q.y+.249)<.009)c=vec3(.87,.792,.615);
   c*=.91+.09*cos(uv.x*36.+sin(uv.y*4.));
  }
  if(tag==216)c=texture2D(scroll,uv).rgb;
  if(tag==217){
    vec2 p=fract(uv*vec2(37.,36.))-.5;
    float ring=abs(length(p)-.346);
    c=mix(c,vec3(.883,.823,.619),.93*(1.-smoothstep(.032,.059+min(.3,fwidth(uv.x)*12.),ring)));
  }
  if(tag>=218&&tag<=221){
    vec2 t=uv;
    if(tag==220)t=vec2(.015+.33*uv.x,.02+.976*uv.y);
    t.y=clamp(t.y,.002,.998)/3.+(tag==218?2.:tag==219?1.:0.)/3.;
    c=texture2D(scroll,t).rgb;
  }
  if(tag==222||tag==224)c=texture2D(scroll,vec2(uv.x*.396,.012+uv.y*.308+(tag==222?.666667:.333333))).rgb;
  if(tag==223)c=texture2D(scroll,vec2(.4542+uv.x*.1416,.202+.788*uv.y)).rgb;
  if(tag>=239&&tag<=244){
    float i=float(tag-239);
    vec2 p=vec2(1152.+mod(i,2.)*192.,924.+floor(i*.5)*75.)+vec2(3.+186.*uv.x,72.-69.*uv.y);
    c=texture2D(scroll,vec2(p.x/2560.,1.-p.y/1152.)).rgb;
  }
  if(tag==236)c=texture2D(scroll,vec2(.454+.542*uv.x,.006+.988*uv.y)).rgb;
  if(tag==226)c=texture2D(scroll,vec2(uv.x*.4446,.01+uv.y*.98)).rgb;
  if(tag==227)c=texture2D(scroll,vec2(.603+uv.x*.394,.003+.994*uv.y)).rgb;
  if(tag==206)c=texture2D(scroll,vec2(.001+.798*uv.x,uv.y)).rgb;
  if(tag==207)c=vec3(1.,.973,.88)*dot(texture2D(scroll,vec2(.801+.198*uv.x/.52,uv.y/1.08)).rgb,vec3(.28,.64,.08));
  if(tag==208){
   float band=smoothstep(.184,.191,uv.y+.018*sin(uv.x*9.))-.87*smoothstep(.211,.224,uv.y+.018*sin(uv.x*9.));
   c=mix(vec3(.78,.746,.645),vec3(.23,.319,.352),clamp(.1+band+.53*(1.-smoothstep(.05,.22,uv.y)),0.,1.));
  }
  if(tag==209){
   float radius=length(uv-vec2(0.,.37));
   if(abs(radius-.146)<.018||radius<.071||abs(uv.y-.063)<.012)c=c.r<.6?vec3(.92,.849,.713):vec3(.199,.302,.337);
  }
  if(tag==246){
    vec2 q=vec2(uv.x,fract(uv.y*5.))-.5;
    float a=atan(q.y,q.x),r=length(q);
    float lotus=abs(r-.209-.081*cos(6.*a));
    float web=min(abs(r-.329),abs(r-.115));
    float braid=abs(abs(q.x)-.405-.028*sin(q.y*25.13));
    float border=abs(abs(q.x)-.462);
    float line=min(min(braid,border),min(web,lotus));
    c=mix(vec3(.273,.101,.089),vec3(.739,.511,.191),1.-smoothstep(.009,.016+fwidth(r),line));
    if(r<.078)c=vec3(.578,.722,.617);
    if(abs(q.x)>.467||abs(uv.y-.5)>.466)c=vec3(.82,.59,.298);
  }
  if(tag==245){
    vec2 p=(uv-.5)*vec2(9.,3.6);
    vec2 q=fract(p+.5)-.5;
    float r=length(q), a=atan(q.y,q.x);
    float line=min(abs(r-.255-.082*cos(8.*a)),min(abs(r-.093),abs(r-.411)));
    float border=min(min(uv.x,1.-uv.x)*2.5,min(uv.y,1.-uv.y));
    float braid=abs(border-.054-.016*cos(uv.x*178.+uv.y*69.));
    float gold=max(1.-smoothstep(.008,.023+fwidth(r),line),1.-smoothstep(.004,.012,braid));
    if(border<.022)gold=1.;
    c=mix(c,vec3(.68,.418,.204),1.-smoothstep(.05,.33,r));
    c=mix(c,vec3(.869,.686,.349),gold*.95);
    c*=.95+.105*repeatLine(uv.y*181.)+.07*repeatLine(uv.x*613.);
  }
  if(tag==211)c*=.925+.086*repeatLine(uv.y*630.)+.093*fleck(uv*vec2(7.,833.));
  c*=1.+.047*thread+.067*(dust-.5);
 }else if(id==${stuffs.indexOf("paint")}&&tag==212){
   vec2 q=uv*vec2(4.381,5.66);
   vec2 p=fract(q)-.5;
   float a=atan(p.y,p.x),r=length(p);
   vec3 shell=mix(vec3(.67,.82,.73),vec3(.88,.679,.61),fleck(uv*55.));
   vec3 gold=vec3(.82,.604,.267)*(.94+.25*fleck(uv*173.));
   float s=abs(r-.235-.079*cos(a*6.));
   if(s<.071||r<.085)c=s>.055||r<.125?shell:gold;
   float vine=sin(6.28318*q.x)*.114;
   if(abs(abs(p.y)-.38-vine)<.018||abs(p.x)+abs(p.y)>.889)c=gold;
   if(abs(p.x)+abs(p.y)>.923)c=shell;
   float edge=min(min(uv.x,.913-uv.x),uv.y);
   if(edge<.046){
      float d=abs(fract(uv.y*31.+uv.x*31.)-.5)+abs(fract(uv.y*31.-uv.x*31.)-.5);
      c=d<.32?shell:d<.47?gold:vHue;
   }
 }else if(id==${stuffs.indexOf("tile")}&&tag==210){
  vec2 p=vec2(fract(uv.x*7.)-.5, (uv.y-.53)*2.);
  float angle=atan(p.y,p.x);
  float blossom=length(p)-.216-.085*cos(angle*6.);
  float arabesque=abs(abs(p.y)-.362-.064*cos(uv.x*44.));
  float line=min(min(abs(blossom),arabesque),abs(length(p)-.084));
  float marks=min(min(abs(uv.y-.109),abs(uv.y-.877)),min(abs(uv.y-.164),abs(uv.y-.956)));
  float dye=max(1.-smoothstep(.009,.023,marks),1.-smoothstep(.019,.048,line));
  c=mix(c, vec3(.16,.265,.45)*(.71+.63*mottle),dye);
 }else if(tag==233){
  float w=fwidth(uv.x);
  float vein=1.-smoothstep(.013,.034+w,abs(uv.x));
  float ribs=repeatLine((uv.y-.166*abs(uv.x))*7.);
  c*=.885+.172*uv.y+.047*ribs+.122*vein+.076*mottle;
 }else if(tag==234||tag==235){
  vec2 q=vPlace.xz;
  float f=fleck(q*1.7),chips=fleck(q*52.),grit=fleck(q*191.);
  float fine=1.-smoothstep(.002,.013,length(fwidth(q)));
  float bed=.56*f+.32*fleck(q*6.)+.12*chips;
  if(tag==234){
    c*=.83+.346*bed+.145*(chips-.5)+fine*(.39*(grit-.5)+.133*(dust-.5));
    c=mix(c,vec3(.318,.333,.261),.45*smoothstep(.642,.819,bed+.047*grit));
  }else{
    c*=.72+.372*bed+.173*chips+.044*(f-.5)+fine*(.23*(grit-.5)+.122*(dust-.5));
    c=mix(c,vec3(.46,.427,.357),.57*smoothstep(.55,.877,bed));
    float shade=texture2D(roots,.5+q/64.).r;
    float moss=smoothstep(.34,.77,shade+.35*(chips-.5)+.73*(bed-.5));
    c=mix(c,vec3(.324,.342,.179)*(.58+bed*.53+chips*.29),moss*.76);
    c*=1.-.32*shade;
  }
 }else if(tag==232){
  vec2 q=fract(vPlace.xz/(rooms.y*.2))-.5;
  float r=length(q), a=atan(q.y,q.x);
  float s=hsh(floor(vPlace.xz/(rooms.y*.2)));
  vec3 leaf=vec3(.37,.479,.28), petals=mix(vec3(.618,.287,.183),vec3(.892,.787,.589),s);
  c=mix(vec3(.156,.188,.209),vec3(.238,.302,.264),s);
  float edge=max(abs(q.x),abs(q.y));
  if(r<.331+.066*cos(8.*a))c=leaf;
  if(r<.228+.074*cos(8.*a+2.79))c=petals*(.87+.13*cos(24.*a));
  if(r<.062||abs(r-.094)<.009||abs(edge-.416)<.009||abs(r-.374)<.006)c=vec3(.86,.646,.309);
  c*=.91+.13*mottle;
 }else if(tag==228){
  vec2 p=vPlace.xz*31.;
  float stone=1., hue=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) {
   vec2 k=floor(p)+vec2(float(i),float(j));
   float seed=hsh(k);
   vec2 delta=(k+.16+.68*vec2(seed,hsh(k+17.))-p)*vec2(.91,1.08);
   float d=dot(delta,delta);
   if(d<stone){stone=d;hue=seed;}
  }
  c*=.937+.208*hue-.333*smoothstep(.035,.36,stone)+.089*(dust-.5);
 }else if(tag==229){
  c*=.89+.081*repeatLine(uv.y*195.)+.042*repeatLine(uv.x*411.)+.083*fleck(uv*vec2(4.,333.));
  float weft=abs(fract(uv.x*12.)-.5);
  c*=1.-.32*smoothstep(.452,.465+fwidth(uv.x)*5.,weft);
 }else if(tag==213){
   vec2 co=vPlace.xz+vec2(vPlace.y*.62,vPlace.y*.595);
   vec2 st=co*vec2(89.,51.);
   float cell=hsh(floor(st));
   vec2 q=fract(st)-.5;
   float fibre=abs(dot(q,vec2(cos(cell*47.),sin(cell*47.))));
   c*=.76+.24*fleck(co*4.)+.19*fleck(co*93.)+.15*(dust-.5);
   c+=vec3(.21,.172,.121)*step(.85,cell)*(1.-smoothstep(.024,.069,fibre));
 }else if(tag==214||tag==215){
   c*=.79+.38*mottle+.3*fleck(uv*84.)+.18*fleck(uv*395.);
 }else if(id==${stuffs.indexOf("straw")}){
  c*=.67+.44*fleck(uv*vec2(244.,5.))+.26*fleck(uv*vec2(75.,1.4))+.19*(dust-.5);
 }else if(id==${stuffs.indexOf("water")}){
  vec2 q=vPlace.xz*vec2(1.4,17.);
  c+=vec3(.43,.38,.31)*smoothstep(.59,.94,fleck(q));
 }else if(id==${stuffs.indexOf("plaster")}){
   vec2 co=vec2(vPlace.x+vPlace.z,vPlace.y);
   c*=.853+.16*fleck(co*1.44)+.091*fleck(co*13.)+.065*fleck(co*81.)+.072*(dust-.5);
   c*=.768+.232*smoothstep(.07,.73,co.y+.21*fleck(co*3.7));
 }else if(id==${stuffs.indexOf("smoked-tile")}){
   c*=.836+.212*mottle+.093*fleck(uv*31.)+.067*(dust-.5);
   if(tag==238){
     vec2 course=uv/vec2(.26,.295);
     vec2 part=fract(course+vec2(.5,0.));
     float x=abs(part.x-.5);
     float shade=.794+.27*smoothstep(.274,.42,x)+.39*(1.-smoothstep(.019,.26,x));
     float line=1.-smoothstep(.01,.11+fwidth(course.y),part.y);
     float uneven=.912+.144*hsh(floor(course+vec2(.5,0.)));
     c*=mix(.922,shade*uneven*(1.-.238*line),1.-smoothstep(.21,.61,fwidth(course.x)));
   }
 }else if(id==${stuffs.indexOf("leaves")}){
  c*=.73+.47*mottle+.21*fleck(uv*60.);
 }else{
  c*=.84+.15*mottle+.11*fleck(uv*42.)+.07*fleck(uv*159.)+.062*(dust-.5);
 }
 return c;
}
`;
export function houseFinish(
	p: Plan,
	map: CanvasTexture,
	roots: CanvasTexture,
	evening: { value: number },
	opened: { value: number },
) {
	const mat = new MeshLambertMaterial({ side: DoubleSide });
	mat.onBeforeCompile = (s) => {
		s.uniforms.scroll = { value: map };
		s.uniforms.roots = { value: roots };
		s.uniforms.rooms = { value: new Vector4(p.l, p.r, p.d, p.y) };
		// Front and rear light enter from different axes on the clay floor and in the reception rooms.
		s.uniforms.aperture = {
			value: new Vector4(
				p.u,
				p.office ? p.door : p.tea ? p.door : 0,
				p.exit,
				p.temple ? 1 : p.tea || p.audience || p.office ? 0 : 2,
			),
		};
		s.uniforms.evening = evening;
		s.uniforms.opened = opened;
		s.uniforms.ceiling = { value: p.top };
		s.vertexShader =
			shared +
			"attribute vec2 aGrain; attribute vec4 aTint, aLook;\n#ifndef USE_INSTANCING\nattribute vec4 aEdges;\n#endif\n" +
			s.vertexShader.replace(
				"#include <begin_vertex>",
				`
 #include <begin_vertex>
 vCourse=aGrain; vHue=aTint.rgb; vSkin=aLook.xyz*255.; 
 #ifdef USE_INSTANCING
 vEdges=vec4(0.); vPlace=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
 #else
 vEdges=aEdges; vPlace=(modelMatrix*vec4(position,1.)).xyz;
 #endif
 `,
			);
		s.fragmentShader =
			shared +
			pattern +
			s.fragmentShader
				.replace(
					"#include <color_fragment>",
					`
 int id=int(vSkin.x+.5);
 vec3 pigment=surface(id,int(vSkin.y+.5),vCourse);
 diffuseColor.rgb=pow(max(vec3(.001),pigment),vec3(2.12))*(vSkin.z/255.);
 `,
				)
				.replace(
					"#include <normal_fragment_maps>",
					`
 #include <normal_fragment_maps>
 // Bend the normal over the last few millimetres of each flat side.
 vec2 edgeSize=vEdges.xy+vEdges.zw;
 vec2 nearest=min(vEdges.xy,vEdges.zw);
 float gap=min(nearest.x,nearest.y);
 vec2 grad=vec2(dFdx(gap),dFdy(gap));
 float blur=length(grad);
 float bevel=min(.0046,.125*min(edgeSize.x,edgeSize.y));
 float amount=(1.-smoothstep(.0,bevel+.47*blur+.00001,gap))*bevel/max(.00001,bevel+.47*blur);
 if(amount>.002){
  vec3 axis=cross(-dFdy(vViewPosition),normal)*grad.x+cross(normal,-dFdx(vViewPosition))*grad.y;
  normal=normalize(normal-.775*amount*axis/max(1.e-10,length(axis)));
  diffuseColor.rgb*=1.+.165*amount;
 }
 if(int(vSkin.y+.5)==238 && id==${stuffs.indexOf("smoked-tile")}){
  float course=vCourse.x/.26;
  float x=fract(course+.5)-.5;
  vec3 right=cross(-dFdy(vViewPosition),normal);
  vec3 up=cross(normal,-dFdx(vViewPosition));
  float relief=sin(x*11.7)*(1.-smoothstep(.16,.32,abs(x)))-.26*sin(x*6.28318);
  vec3 slope=right*dFdx(course)+up*dFdy(course);
  normal=normalize(normal+.881*relief*slope/max(1.e-9,length(slope))*(1.-smoothstep(.18,.6,fwidth(course))));
 }
 `,
				)
				.replace(
					"#include <opaque_fragment>",
					`
 vec3 q=vPlace;
 float back=q.z+rooms.z;
 float edge=min(q.x-rooms.x,rooms.y-q.x);
 float inner=smoothstep(-.28,.36,min(edge,min(back,-q.z)));
 float entry=exp(-abs(q.z)*.68);
 float window=exp(-abs(back)*.69)*(.36+.64*opened);
 float floorH=q.y-rooms.w;
 float occlusion=.44+.56*smoothstep(-.03,.41,min(edge,abs(floorH)+.13));
 float glow=(entry+window)*.56+.27;
 float underBeam=smoothstep(ceiling-1.38,ceiling+.08,q.y);
 float shaded=1.-.47*underBeam;
 float inside=inner*(1.-smoothstep(ceiling,ceiling+.31,q.y));
 vec3 N=inverseTransformDirection(normal,viewMatrix);
 vec3 V=normalize(cameraPosition-q);
 vec3 reflected=reflect(-V,N);
 float floorFacing=smoothstep(.6,.92,N.y);
 // Light wells recede into the ceiling and around the walls. Grazing reflections
 // follow the actual direction of the openings, including the moving shoji.
 float door=exp(-abs(q.x-aperture.y)*.362)*exp(-abs(q.z)*.52);
 float garden=aperture.w>1.5?exp(-abs(q.x-aperture.z)*.52-abs(back)*.49)*(.54+.46*opened):0.;
 float aisle=aperture.w==1.?exp(-abs(edge)*.87)*(.82-.39*underBeam):0.;
 float lightWell=door+garden+aisle;
 outgoingLight*=mix(1.,occlusion*(.732+.594*lightWell)*shaded,inside);
 outgoingLight+=inside*diffuseColor.rgb*mix(vec3(1.,.826,.584),vec3(1.,.587,.318),evening)*(.024+.264*lightWell)*(1.-.72*underBeam);
 float level=smoothstep(.01,.33,reflected.y)*(1.-smoothstep(.36,.91,reflected.y));
 float wash=level*max(0.,reflected.z*door-reflected.z*garden)+aisle*abs(reflected.x)*level;
 if(id==${stuffs.indexOf("timber")}||id==${stuffs.indexOf("planks")}){
   float satin=.47+.53*fleck(vCourse*vec2(3.,58.));
   outgoingLight+=vec3(.241,.19,.142)*wash*satin*(.29+.88*floorFacing)*(.71-.39*evening);
   float luster=pow(max(0.,dot(reflected,normalize(vec3(-.65,.76,.9)))),20.);
   outgoingLight+=vec3(.122,.089,.071)*luster*satin*(1.-.73*inside);
 }
 if(id==${stuffs.indexOf("cloth")} && int(vSkin.y+.5)==201){
   outgoingLight+=vec3(.182,.149,.085)*wash*(.73-.52*evening);
 }
 int finish=int(vSkin.y+.5);
 if((finish>=218&&finish<=221)||finish==236||finish==245){
   float g=max(0.,pigment.r-pigment.b);
   float gleam=.17+.129*sin(normalize(vViewPosition).x*4.3+q.y*.238);
   outgoingLight+=vec3(1.,.639,.163)*g*gleam*(.94-.41*evening)*(finish==236?.48:1.);
 }
 if(finish==231)outgoingLight+=vec3(1.,.642,.187)*(1.32+evening*.496);
 if(finish==215){
   vec3 r=reflect(-normalize(vViewPosition),normal);
   outgoingLight+=vec3(.096,.083,.061)*pow(max(0.,sin(r.x*3.3+1.37)),19.)*smoothstep(-.1,.69,r.y);
 }
 if(id==${stuffs.indexOf("paper")}){
   float height=smoothstep(rooms.w,rooms.w+1.7,q.y);
   float light=.24+.82*height+.12*fleck(vec2(q.x+q.z,q.y)*1.61);
   outgoingLight+=mix(vec3(.921,.873,.74),vec3(.94,.50,.205),evening)*(.21+.68*glow)*(1.-evening*.55)*light;
 }
 if(id==${stuffs.indexOf("smoked-tile")}){
   vec3 ray=reflect(-normalize(vViewPosition),normal);
   outgoingLight+=vec3(.102,.114,.14)*smoothstep(.18,.9,ray.y)*(.64+.36*normal.y);
 }
 if(id==${stuffs.indexOf("embers")})outgoingLight+=vec3(.92,.14,.018);
 if(finish==230){
  float metal=.27*fleck(vec2(q.x+q.z,q.y)*49.)+.73*fleck(vec2(q.x-q.z,q.y)*183.);
  vec3 ray=reflected;
  float glint=pow(max(0.,dot(ray,normalize(vec3(-.59,.43,.68)))),12.);
  float glint2=pow(max(0.,dot(ray,normalize(vec3(.69,.275,.55)))),17.);
  float env=.134*smoothstep(-.23,.66,ray.y)+.063*(1.-abs(ray.z));
  outgoingLight=outgoingLight*(.594+.443*metal)+pigment*vec3(1.,.849,.596)*(.83*glint+.66*glint2+env)*(.64+.65*metal);
 }else if(id==${stuffs.indexOf("paint")}&&vHue.r>.7&&vHue.b<.4){
   vec3 ray=reflect(-normalize(vViewPosition),normal);
   float shine=.5+.5*sin(9.*ray.x+5.*ray.y);
   outgoingLight+=vec3(.39,.268,.13)*(.085+.754*pow(shine,7.));
 }
 if(int(vSkin.y+.5)==210 && id==${stuffs.indexOf("tile")}){
  vec3 ray=reflect(-normalize(vViewPosition),normal);
  outgoingLight+=vec3(.72,.79,.77)*smoothstep(.95,.998,sin(ray.x*4.+.7))*(.31+.23*ray.y);
 }
 if(id==${stuffs.indexOf("water")})outgoingLight+=vec3(.073,.139,.18);
 if(id==${stuffs.indexOf("paint")}||id==${stuffs.indexOf("iron")}||id==${stuffs.indexOf("timber")}){
 float fres=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),4.);
 outgoingLight+=vec3(.121,.093,.069)*fres*(.073+.5*glow);
 }
 #include <opaque_fragment>
 `,
				);
	};
	return mat;
}
