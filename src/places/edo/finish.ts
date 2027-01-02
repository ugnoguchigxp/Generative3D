import {
	CanvasTexture,
	DoubleSide,
	MeshLambertMaterial,
	Vector3,
	type Texture,
} from "three";
import { stuffs } from "../../algorithms/house/stuffs";
import { seals } from "../../algorithms/edo/build";
import { wares } from "../../algorithms/edo";

export const sunDirection = new Vector3(50, 24, 11);

/** White in this sheet takes the colour of the ink, black that of the cloth or signboard. */
export function shopSigns() {
	const paper = document.createElement("canvas");
	paper.width = paper.height = 1536;
	const c = paper.getContext("2d")!;
	c.fillStyle = "#000";
	c.fillRect(0, 0, 1536, 1536);
	c.textAlign = "center";
	c.textBaseline = "middle";
	c.fillStyle = c.strokeStyle = "#fff";
	c.lineWidth = 4;
	for (let i = 0; i < 62; i++) {
		c.save();
		c.translate(96 + 192 * (i % 8), 96 + 192 * Math.floor(i / 8));
		c.beginPath();
		c.rect(-94, -94, 188, 188);
		c.clip();
		const word = (s: string, y: number, size: number) => {
			c.font = "bold " + size + 'px "YuMincho", "Hiragino Mincho ProN", serif';
			c.fillText(s, 0, y);
		};
		const trade = Object.values(wares).find((entry) => entry.sign === i);
		if (trade) {
			const letters = [...trade.name];
			const step = 166 / letters.length;
			c.scale(1, step / 134);
			letters.forEach((t, k) =>
				word(t, (k - (letters.length - 1) / 2) * 134 + 4, 128),
			);
		} else if (i >= 17 && i <= 19) {
			c.lineWidth = 2;
			for (let y = -94; y < 109; y += 16)
				for (let x = -104; x < 119; x += 38) {
					const u = x + (((y + 94) / 16) % 2) * 19;
					if (i === 17) {
						c.fillStyle = "#000";
						c.beginPath();
						c.arc(u, y, 19, Math.PI, 2 * Math.PI);
						c.fill();
						for (const r of [5, 10, 15, 19]) {
							c.beginPath();
							c.arc(u, y, r, Math.PI, 2 * Math.PI);
							c.stroke();
						}
					} else if (i === 18) {
						c.beginPath();
						c.moveTo(u - 19, y);
						c.lineTo(u, y + 16);
						c.lineTo(u + 19, y);
						c.stroke();
						c.fillRect(u - 3, y - 3, 6, 6);
					} else {
						for (let k = 0; k < 5; k++) {
							const a = k * Math.PI * 0.4;
							c.beginPath();
							c.arc(
								u + Math.cos(a) * 6,
								y + Math.sin(a) * 6,
								3.45,
								0,
								2 * Math.PI,
							);
							c.fill();
						}
					}
				}
		} else if (i >= 14 && i <= 16) {
			for (let x = 0; x < 10; x++)
				for (let y = 0; y < 12; y++) {
					if (i === 14) c.fillRect(x * 19 - 92, y * 17 - 96, 3, 16);
					if (i === 15) {
						c.beginPath();
						c.arc(x * 21 - 96 + (y % 2) * 10, y * 17 - 92, 4.6, 0, Math.PI * 2);
						c.fill();
					}
					if (i === 16 && (x + y) & 1)
						c.fillRect(x * 20 - 96, y * 17 - 96, 20, 17);
				}
		} else if ((i >= 50 && i <= 54) || i >= 58) {
			const text = (
				{
					50: "奉書紙",
					51: "紙問屋",
					52: "御呉服",
					53: "呉服店",
					54: "天水",
					58: "奉書",
					59: "小紋",
					60: "半紙",
					61: "縮緬",
				} as Record<number, string>
			)[i]!;
			c.fillRect(-95, -89, 190, 3);
			c.fillRect(-95, 83, 190, 3);
			c.fillRect(-95, 89, 190, 2);
			c.scale(1, text.length === 3 ? 0.391 : 0.533);
			[...text].forEach((ch, k) =>
				word(ch, (k - (text.length - 1) * 0.5) * 141 + 4, 135),
			);
		} else if (i < seals.length) {
			c.beginPath();
			c.arc(0, 0, 62, 0, Math.PI * 2);
			c.stroke();
			word(seals[i]!, 4, 79);
		} else if (i === 24 || i === 25) {
			word(i === 24 ? "紙" : "呉", 3, 78);
		} else if (i >= 26 && i < 50) {
			c.strokeRect(-84, -90, 168, 180);
			c.scale(1, 0.45);
			const cloth = i >= 26 + seals.length;
			const text =
				seals[(i - 26) % seals.length]! + "屋" + (cloth ? "呉服" : "紙店");
			[...text].forEach((t, k) => word(t, -125 + 86 * k, 79));
		}
		c.restore();
	}
	const tex = new CanvasTexture(paper);
	tex.anisotropy = 4;
	return tex;
}

const noise = /* glsl */ `
float salt(vec2 uv) {
 vec3 p=fract(uv.xyx*vec3(0.1031,0.1030,0.0973));
 p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float grain(vec2 uv){
 vec2 p=floor(uv), q=fract(uv);q=q*q*(3.-2.*q);
 return mix(mix(salt(p),salt(p+vec2(1,0)),q.x),mix(salt(p+vec2(0,1)),salt(p+1.),q.x),q.y);
}
`;
const vary = /* glsl */ `
varying vec3 vAt;
varying vec3 vRay;
varying vec2 vWood;
varying vec3 vPaint;
varying vec4 vClip;
varying float vWarm;
flat varying vec2 vKind;
`;
/** The outdoor house vertex layout, lit with the same sun and shadows as the instanced props. */
export function finish(
	sheet: CanvasTexture,
	road: number,
	lights: { value: number },
	reflection?: { value: Texture | null },
	flip = 0,
) {
	const mat = new MeshLambertMaterial({ side: DoubleSide });
	mat.onBeforeCompile = (shader) => {
		shader.uniforms.uMarks = { value: sheet };
		shader.uniforms.uRoad = { value: road };
		shader.uniforms.uRain = reflection ?? { value: null };
		shader.uniforms.uWarm = lights;
		shader.uniforms.uFlip = { value: flip };
		shader.vertexShader =
			vary +
			`
 attribute vec2 aGrain;
 attribute vec3 aLook;
 attribute vec3 aTint;
 attribute float aWarm;
 uniform float uFlip;
 ` +
			shader.vertexShader
				.replace(
					"#include <begin_vertex>",
					`
 #include <begin_vertex>
 vWood=aGrain;vKind=floor(aLook.xy*255.+.5);vAt=position;
 vRay=(uFlip==0.?position:(modelMatrix*vec4(position,1.)).xyz)-cameraPosition;
 vPaint=aTint*(.4+.6*aLook.z);vWarm=aWarm;`,
				)
				.replace(
					"#include <project_vertex>",
					"#include <project_vertex>\n vClip=gl_Position;",
				);
		shader.fragmentShader =
			vary +
			noise +
			`
 uniform sampler2D uMarks;
 uniform sampler2D uRain;
 uniform float uWarm;
 uniform float uRoad;
 uniform float uFlip;
 ` +
			shader.fragmentShader.replace(
				"#include <color_fragment>",
				`
 vec2 g=vWood;
 float seed=vKind.y;
 int kind=int(vKind.x);
 vec3 paint=vPaint;
 float px=max(length(dFdx(vAt)),length(dFdy(vAt)));
 float nearDetail=1.-smoothstep(.009,.065,px);
 if(kind==${stuffs.indexOf("timber")}||kind==${stuffs.indexOf("siding")}){
  bool siding=kind==${stuffs.indexOf("siding")};
  if(siding){
   g=vec2(vAt.x+vAt.z,vAt.y);
   float joint=fract(g.y/.179);
   paint*=.97+.15*salt(vec2(floor(g.y/.179),seed))-.31*nearDetail*(1.-smoothstep(0.,.066,joint));
  }
  vec2 a=vec2(g.x,g.y*19.)+seed;
  float n=grain(a+grain(a*.57));
  float fibre=grain(vec2(a.x*3.,a.y*6.)+n);
  float knots=grain(vec2(g.x*1.57,g.y*7.)+seed);
  float lines=grain(vec2(g.x*1.29,g.y*124.+knots*3.+n*1.3));
  paint*=.71+.31*n+.21*mix(.5,lines,nearDetail);
  paint*=.89+.22*mix(.5,fibre,nearDetail);
  float wear=grain(vAt.xz*vec2(5.6,3.3)+vec2(vAt.y*3.1,.0));
  paint*=mix(vec3(.64,.73,.79),vec3(1.),smoothstep(.0,.89,vAt.y-.33*wear));
  paint=mix(paint,vec3(.46,.411,.356),smoothstep(.62,.97,knots)*.32);
  float stain=grain(vec2((vAt.x+vAt.z)*5.7,vAt.y*1.58))*.58+grain(vAt.xz*19.+vAt.y*1.2)*.42;
  paint*=.973+.084*wear-.188*smoothstep(.56,.89,stain);
 }else if(kind==${stuffs.indexOf("smoked-tile")}){
  vec2 uv=g/vec2(.23,.225);
  vec2 p=fract(uv);
  float rib=sin(6.283*p.x+.32);
  float join=smoothstep(.843,.997,p.y);
  float detail=1.-smoothstep(.035,.17,px);
  paint*=.93+detail*(.19*rib+.19*pow(max(0.,rib),4.)-.26*join+.14*(salt(floor(uv))-.5));
 }else if(kind==${stuffs.indexOf("tile")}){
  // Concentric ridges and a threefold swirl on the end of each round tile.
  vec2 p=g/.065;
  float r=length(p), a=atan(p.y,p.x);
  float relief=cos(3.*a+7.4*r);
  float crest=smoothstep(.29,.45,relief)*smoothstep(.0,.18,r)*(1.-smoothstep(.61,.67,r));
  float lip=1.-smoothstep(.011,.063,abs(r-.82));
  paint*=.59+.27*lip+.35*crest+.19*p.y+.11*grain(g*161.);
 }else if(kind==${stuffs.indexOf("slate")}){
  float course=fract(g.x/.24);
  paint*=.91+.095*grain(g*26.)-.35*smoothstep(.9,1.,course);
 }else if(kind==${stuffs.indexOf("earth")}){
  if(cameraPosition.y<0.)discard;
  vec2 p=vAt.xz;
  if(uFlip<0.)p.x=-p.x;
  float edge=abs(p.y)-uRoad*.5;
  float rock=grain(p*12.7)+grain(p*26.4)*.57;
  float weather=grain(p*.696)+grain(p*2.64)*.41+.25*rock;
  float track=abs(abs(p.y+.18*sin(p.x*.273)+.064*weather)-.926);
  float ruts=1.-smoothstep(.002,.18,track+.052*(rock-1.));
  float mud=1.-smoothstep(.52,1.05,weather-.28*ruts);
  float ripple=grain(p*vec2(2.5,32.));
  vec3 ray=normalize(vRay);
  float sheen=pow(1.-abs(ray.y),3.);
  float water=1.-smoothstep(.587,.722,weather-.185*ruts+.036*ripple);
  paint*=.68+.193*rock+.16*grain(p*.37)+.12*nearDetail*grain(p*81.);
  paint*=1.-.26*mud-.113*ruts-.32*(1.-smoothstep(.0,1.52,abs(edge)));
  paint*=1.-.107*smoothstep(.0,1.,edge);
  paint*=1.-.25*nearDetail*smoothstep(.63,.867,grain(p*52.));
  float wet=(.131*mud+water*.79)*(.18+.82*sheen);
  paint*=1.-.74*wet;
  vec2 reflectedUV=vClip.xy/vClip.w*vec2(.5,-.5)+.5;
  reflectedUV+=vec2(rock-.79,ripple-.5)*vec2(.004,.019);
  if(cameraPosition.y<12.)totalEmissiveRadiance+=wet*texture2D(uRain,reflectedUV).rgb;
 }else if(kind==${stuffs.indexOf("water")}){
  vec3 ray=normalize(vAt-cameraPosition);
  totalEmissiveRadiance+=vec3(.34,.44,.51)*(.16+.49*pow(1.-abs(ray.y),2.))*(.65+.35*grain(vAt.xz*vec2(4.,52.)));
 }else if(kind==${stuffs.indexOf("lettered")}){
  if(seed>=50.&&!gl_FrontFacing)g.x=1.-g.x;
  vec2 uv=(vec2(mod(seed,8.),7.-floor(seed/8.))+clamp(g,.006,.994))/8.;
  float mark=texture2D(uMarks,uv).r;
  bool fabric=seed<26.||(seed>=50.&&seed<=54.);
  if(seed<12.||seed==24.||seed==25.){
    mark=max(mark,.67*(1.-smoothstep(.003,.008,abs(g.y-.053))));
    mark=max(mark,.67*(1.-smoothstep(.005,.010,abs(g.y-.089))));
  }
  float patina=grain(g*vec2(5.,2.7));
  paint=mix(paint,fabric?vec3(.977,.891,.704):vec3(.121,.089,.07),mark*(seed>=14.&&seed<=19.?.49:.99));
  paint*=.817+.171*patina+.116*grain(g*vec2(80.,11.))+.065*nearDetail*grain(g*vec2(190.,246.));
  if(fabric)paint*=.848+.152*smoothstep(.0,.42,1.-g.y);
 }else{
  paint*=.93+.091*grain(g*3.7)+.065*grain(g*17.);
 }
 paint*=.73+.27*smoothstep(-.07,.65,vAt.y+.065*grain(vAt.xz*4.))+.21*float(kind==${stuffs.indexOf("earth")});
 diffuseColor.rgb=pow(max(paint,vec3(.001)),vec3(2.12));
 totalEmissiveRadiance+=diffuseColor.rgb*vWarm*uWarm*vec3(1.62,.577,.126);
 if(kind==${stuffs.indexOf("paper")}){
  float wick=grain(vAt.xz*1.78+vAt.y*.66);
  totalEmissiveRadiance+=vec3(.238,.112,.027)*wick*wick;
 }
 `,
			);
	};
	return mat;
}

export const skyFragment =
	noise +
	/* glsl */ `
 varying vec3 vDir;
 void main(){
  vec3 v=normalize(vDir);
  float h=max(0.,v.y);
  vec2 p=v.xz/(h+.07)*vec2(1.6,4.);
  float cloud=.46*grain(p)+.26*grain(p*2.2)+.14*grain(p*5.)+.09*grain(p*14.)+.05*grain(p*31.);
  float sun=max(.0,dot(v,normalize(vec3(${sunDirection.toArray().join(",")}))));
  vec3 c=mix(vec3(1.62,.875,.448),vec3(.051,.238,.446),sqrt(min(1.,h*1.72)));
  c=mix(c,vec3(1.24,1.013,.86),smoothstep(.481,.77,cloud)*.815);
  c+=vec3(1.0,.574,.26)*(.418*pow(sun,29.)+1.41*pow(sun,416.)+24.*smoothstep(.99967,.99986,sun));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }
`;

/** The same shop seal printed round the ribs of the lantern. The instance
 * carries its owner's letter in the red channel. The black end caps stay unlit. */
export function lanternPaper(sheet: CanvasTexture) {
	const mat = new MeshLambertMaterial();
	mat.onBeforeCompile = (shader) => {
		const varying = "varying vec3 vPaper; flat varying float vSeal;\n";
		shader.uniforms.uMarks = { value: sheet };
		shader.vertexShader =
			varying +
			shader.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\n vPaper=position; vSeal=instanceColor.r;",
			);
		shader.fragmentShader =
			varying +
			noise +
			"uniform sampler2D uMarks;\n" +
			shader.fragmentShader.replace(
				"#include <color_fragment>",
				`
   float y=vPaper.y;
   diffuseColor.rgb=vec3(.034,.018,.012);
   if(y>.05&&y<.52){
    float a=atan(vPaper.x,vPaper.z);
    vec2 p=vec2(fract(.5+a*.477465),(y-.285)*3.13+.5);
    vec2 uv=(vec2(mod(vSeal,8.),7.-floor(vSeal/8.))+clamp(p,.012,.988))/8.;
    float ink=texture2D(uMarks,uv).r;
    float rib=smoothstep(.54,.968,cos((y-.045)*235.62));
    float middle=smoothstep(.0,.135,min(y-.05,.52-y));
    float band=1.-smoothstep(.003,.009,abs(abs(y-.285)-.185));
    float glow=(.68+.35*grain(p*vec2(52.,131.))+.17*middle)*(1.-.33*rib)*(1.-.964*max(ink,band));
    diffuseColor.rgb+=glow*vec3(.46,.188,.044);
    totalEmissiveRadiance+=glow*vec3(1.62,.456,.074)*(.278+.72*middle);
   }
  `,
			);
	};
	return mat;
}
