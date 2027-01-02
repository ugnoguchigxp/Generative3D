import { stuffs } from "../../algorithms/house/stuffs";
import { trades } from "../../algorithms/european-town/shops";
import { lampsGlsl } from "../grounds/lamps";

// A single sheet of gold leaf masks. The row after the words is for the two faces of a projecting sign.
export function goldLeaf() {
	const sheet = document.createElement("canvas");
	sheet.width = 2048;
	sheet.height = 1024;
	const c = sheet.getContext("2d")!;
	c.fillStyle = "#000";
	c.fillRect(0, 0, sheet.width, sheet.height);
	c.fillStyle = c.strokeStyle = "#fff";
	c.textAlign = "center";
	c.textBaseline = "middle";
	c.font = "bold 85px Georgia, serif";
	for (const [j, row] of trades.entries())
		for (const [i, word] of row.entries()) {
			c.save();
			c.translate(512 * i + 256, 128 * j + 64);
			c.fillText(word, 0, 5, 448);
			for (const d of [-1, 1]) {
				c.save();
				c.translate(d * 238, 0);
				c.rotate(Math.PI / 4);
				c.fillRect(-8, -8, 16, 16);
				c.restore();
			}
			c.restore();
		}
	for (let i = 0; i < 4; i++) {
		c.save();
		c.translate(512 * i + 256, 128 * trades.length + 64);
		c.scale(4, 1);
		c.lineWidth = 2.3;
		c.strokeRect(-59, -59, 118, 118);
		c.strokeRect(-54, -54, 108, 108);
		const oval = (x: number, y: number, w: number, h: number, tilt = 0) => {
			c.beginPath();
			c.ellipse(x, y, w, h, tilt, 0, Math.PI * 2);
			c.fill();
		};
		if (i === 0) {
			for (const d of [-1, 0, 1]) {
				c.save();
				c.translate(0, 38);
				c.rotate(d * 0.55);
				c.fillRect(-1.25, -63, 2.5, 64);
				for (let j = 0; j < 4; j++)
					for (const k of [-1, 1])
						oval(k * 5, -23 - j * 11, 4.1, 8.3, 0.65 * k);
				oval(0, -69, 4.2, 10);
				c.restore();
			}
		} else if (i === 1) {
			c.beginPath();
			c.arc(0, -5, 32, 0, Math.PI);
			c.fill();
			c.fillRect(-36, -12, 72, 6);
			c.fillRect(-19, 25, 38, 6);
			c.rotate(0.65);
			c.fillRect(-4, -41, 8, 29);
			oval(0, -40, 5, 5);
		} else if (i === 2) {
			for (let row = 0; row < 4; row++)
				for (let k = 0; k < 4 - row; k++)
					oval(17 * (k - (3 - row) / 2), row * 15 - 12, 7.4, 7.5);
			oval(-13, -28, 15, 6, 0.39);
			oval(7, -31, 4, 13, 0.6);
		} else {
			for (const d of [-1, 1]) {
				c.save();
				c.scale(d, 1);
				c.beginPath();
				c.moveTo(2, -21);
				c.quadraticCurveTo(19, -33, 34, -25);
				c.lineTo(34, 19);
				c.quadraticCurveTo(19, 13, 2, 26);
				c.fill();
				c.beginPath();
				c.moveTo(0, 32);
				c.lineTo(21, 25);
				c.lineTo(40, 26);
				c.lineTo(40, -21);
				c.stroke();
				c.restore();
			}
		}
		c.restore();
	}
	return sheet;
}

export const trimFace = /* glsl */ `
${lampsGlsl}
uniform sampler2D uBoards;
varying vec3 vWorld,vNormal,vTint;
varying vec2 vGrain;
flat varying vec2 vStuff;
void main(){
 vec3 n=normalize(vNormal);
 vec3 eye=cameraPosition-vWorld;
 int kind=int(vStuff.x);
 vec3 light=litWith(n,shadowAt(vWorld,n))+lampsOn(vWorld+uBase,n);
 if(kind==${stuffs.indexOf("glass")}){
 // A curtain is behind the glazing. As one walks past it, the curtain
 // moves against the reveal and the sky moves against the glass.
 vec3 v=normalize(eye);
 float seed=vStuff.y;
 float cosine=max(.12,dot(n,v));
 vec2 side=vec2(n.z,-n.x);
 vec2 uv=vGrain-vec2(dot(side,v.xz),v.y)*vec2(.109,.073)/cosine;
 float mode=fract(seed*.327);
 float filterWidth=max(fwidth(uv.x),fwidth(uv.y));
 float fold=.5+.5*cos(uv.x*83.+.6*sin(uv.y*5.+seed))*(1.-smoothstep(.015,.08,filterWidth));
 float part=abs(uv.x-.5)+.092*sin(uv.y*4.+seed);
 float mask=smoothstep(.13,.18,part-.16*hash(vec3(seed)))*step(.21,mode);
 float blind=smoothstep(.57,.583,uv.y+.28*sin(seed))*step(.78,mode);
 float pleat=cos(uv.y*173.)*(1.-smoothstep(.006,.038,filterWidth));
 float shade=smoothstep(.04,.22,1.-vGrain.y)*smoothstep(0.,.147,min(vGrain.x,1.-vGrain.x));
 vec3 linen=mix(vec3(.687,.553,.409),vec3(.578,.666,.691),fract(seed*.461));
 vec3 interior=mix(vec3(.056,.072,.091),linen*(.55+.46*fold),mask);
 interior=mix(interior,vec3(.546,.441,.326)*(.86+.14*pleat),blind);
 vec3 pane=interior*(.61*light+.255*(1.-uNight))*(.52+.48*shade);
 float home=step(.42,fract(seed*.618));
 pane+=home*uNight*vec3(1.,.674,.32)*(.58+.21*fold*mask+.2*uv.y);
 vec3 reflected=reflect(-v,n);
 reflected.y=abs(reflected.y)+.026*floor(vGrain.y*4.);
 pane+=skyAt(normalize(reflected))*(.251+.47*pow(1.-cosine,3.))*(.53+.47*shade);
 gl_FragColor=vec4(fogged(pane,length(eye),v),1.);
 return;
 }
 if(kind==${stuffs.indexOf("lamp")}){
 vec2 p=vGrain-.5;
 float flame=exp(-dot(p*vec2(12.,5.),p*vec2(12.,5.)));
 float fall=clamp(1.-2.6*dot(p,p),0.,1.);
 float grit=.91+.13*noise2(vGrain*31.);
 vec3 amber=mix(vec3(.45,.199,.051),vec3(1.4,.903,.361),fall);
 vec3 glow=amber*grit*(.76+.64*uNight)+vec3(1.,.88,.51)*flame*1.67;
 gl_FragColor=vec4(fogged(glow,length(eye),normalize(eye)),1.);
 return;
 }
 if(kind==${stuffs.indexOf("leaves")} || kind==${stuffs.indexOf("plaster")}){
 bool flower=kind==${stuffs.indexOf("plaster")};
 if(flower && uBare>.4)discard;
 vec3 plant=flower?vTint:mix(vTint,vec3(.54,.233,.096),uAutumn*.74);
 plant*=1.-.63*uBare;
 plant*=.72+.41*vGrain.y+.25*hash(vec3(vStuff.y));
 plant+=.065*(1.-smoothstep(.015,.035,abs(vGrain.x-.5)));
 gl_FragColor=vec4(fogged(plant*(light+.068),length(eye),normalize(eye)),1.);
 return;
 }
 if(kind==${stuffs.indexOf("straw")}){
 vec2 q=vGrain;
 float flour=noise2(q*19.+vStuff.y);
 float nick=abs(fract((q.x+.31*q.y)*1.65+.5)-.5);
 float topping=(1.-smoothstep(.038,.118,nick))*(1.-smoothstep(.35,.78,length(q*vec2(.76,1.))))*step(.1,n.y);
 vec3 bread=mix(vTint*mix(.614,1.13,n.y),vec3(.955,.775,.502),topping)*(.854+.24*flour);
 gl_FragColor=vec4(fogged(bread*(light+.054),length(eye),normalize(eye)),1.);
 return;
 }
 vec2 origin=vec2(mod(vStuff.y,4.),7.-floor(vStuff.y/4.));
 float gilt=texture2D(uBoards,(origin+vGrain)/vec2(4.,8.)).r;
 vec3 face=mix(vTint*.79,vec3(.99,.805,.48),gilt);
 face*=.94+.12*noise2(vGrain*vec2(6.,58.));
 gl_FragColor=vec4(fogged(face*(light+.19*gilt),length(eye),normalize(eye)),1.);
}
`;
