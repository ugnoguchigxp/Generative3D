import * as T from "three";
import type { Built } from "../../../src/algorithms/house/pieces";
import { stuffs } from "../../../src/algorithms/house/stuffs";
import { mesh } from "./shapes";

/** Material coordinates follow the member through the lift. Keep the grain in metres. */
const weather = /* glsl */ `
varying vec2 vGrain;
varying vec2 vStock;
float speck(vec2 xy) {
 vec3 p=fract(vec3(xy.xyx)*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float wash(vec2 xy){
 vec2 p=floor(xy),t=fract(xy);
 t=t*t*(3.-2.*t);
 return mix(mix(speck(p),speck(p+vec2(1,0)),t.x),
  mix(speck(p+vec2(0,1)),speck(p+1.),t.x),t.y);
}
`;

const patina = /* glsl */ `
 float typeId=floor(vStock.x+.5);
 vec2 p=vGrain+vec2(vStock.y*.431, vStock.y*1.147);
 float px=length(fwidth(p));
 float detail=1.-smoothstep(.003,.033,px);
 float blotch=wash(p*vec2(2.,2.6));
 float grain=wash(p*vec2(21.,33.));
 float pore=mix(.5,speck(floor(p*289.)),detail);
 float relief=0.;
 if(typeId==${stuffs.indexOf("old-wood")}.||typeId==${stuffs.indexOf("old-paint")}.){
  float bend=p.y+.022*wash(p*vec2(1.3,6.))+.004*sin(3.*p.x);
  vec2 knot=fract(p*vec2(.72,4.))-.5;
  float heart=exp(-dot(knot*vec2(24.,5.),knot*vec2(24.,5.)));
  bend+=heart*.02;
  float ring=wash(vec2(p.x*1.6,bend*76.));
  float fibres=wash(vec2(p.x*10.,bend*302.));
  float lines=(.52*(ring-.5)+.47*(fibres-.5)*detail)*(1.-smoothstep(.016,.08,px));
  float tint=1.+lines+.33*(blotch-.5)-.44*heart+.22*(pore-.5);
  if(typeId==${stuffs.indexOf("old-paint")}.){
   float chip=smoothstep(.715,.855,blotch*.48+.31*fibres+.21*grain);
   diffuseColor.rgb=mix(diffuseColor.rgb*(.97+.27*lines),vec3(.201,.139,.088)*tint,chip);
  }else{
   diffuseColor.rgb*=tint;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.202,.167),.18*blotch);
  }
  roughnessFactor=.79;
  relief=.00064*lines;
 }else if(typeId==${stuffs.indexOf("iron")}.||typeId==${stuffs.indexOf("paint")}.){
  diffuseColor.rgb*=1.21;
  float oxide=smoothstep(.66,.83,.39*blotch+.35*grain+.26*pore);
  diffuseColor.rgb*=.77+.21*grain+.21*blotch+.14*(pore-.5);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.126,.05,.021),oxide*.69);
  metalnessFactor=.18;
  roughnessFactor=.42+.14*grain+.16*oxide;
  relief=.00014*grain;
 }else{
  diffuseColor.rgb*=.68+.28*blotch+.36*grain+.51*(pore-.5);
  roughnessFactor=.94;
  relief=.00042*pore;
 }
`;

/** The stage uses its own lighting and weather for the same stock and grain attributes. */
export function finished(data: Built, name: string) {
	const part = mesh(data);
	const g = part.geometry;
	g.setAttribute("grain", new T.Float32BufferAttribute(data.grain, 2));
	const stock = new Float32Array(data.grain.length);
	for (let i = 0; i < stock.length / 2; i++) {
		stock[i * 2] = data.look[3 * i]!;
		stock[i * 2 + 1] = data.look[3 * i + 1]!;
	}
	g.setAttribute("stock", new T.BufferAttribute(stock, 2));
	part.material.side = T.FrontSide;
	part.material.onBeforeCompile = (shader) => {
		shader.vertexShader =
			"attribute vec2 grain,stock; varying vec2 vGrain,vStock;\n" +
			shader.vertexShader.replace(
				"#include <begin_vertex>",
				"#include <begin_vertex>\n vGrain=grain; vStock=stock;",
			);
		shader.fragmentShader =
			weather +
			shader.fragmentShader.replace(
				"#include <normal_fragment_begin>",
				patina +
					`
   #include <normal_fragment_begin>
   vec3 gx=dFdx(vViewPosition),gy=dFdy(vViewPosition);
   vec3 a=cross(gy,normal),b=cross(normal,gx);
   float denom=dot(gx,a);
   vec3 slope=a*dFdx(relief)+b*dFdy(relief);
   normal=normalize(normal+sign(denom)*slope/max(.0000001,abs(denom)));
  `,
			);
	};
	part.castShadow = part.receiveShadow = true;
	part.name = name;
	return part;
}
