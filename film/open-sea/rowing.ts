// The longship's oars, blade rings and wake use this surface in world
// metres. Keep the height contract of ocean(scene) for those callers.
export const wave = (x: number, z: number, t: number) =>
	0.23 * Math.sin(z * 1.53 + x * 0.52 + t * 1.8) +
	0.14 * Math.sin(z * 0.7 - x * 0.78 + t * 1.31) +
	0.072 * Math.sin(3.7 * z + x * 1.26 + 2.7 * t);
const waves = `
vec3 phase(vec2 p){
 return p.x*vec3(.52,-.78,1.26)+p.y*vec3(1.53,.7,3.7)+second*vec3(1.8,1.31,2.7);
}
const vec3 amplitude=vec3(.23,.14,.072);
`;
export const displacement =
	waves +
	`
vec3 displace(vec3 p) {
 p.y+=swell*dot(amplitude,sin(phase(p.xz)));
 return p;
}
`;
export const surface =
	waves +
	`
vec3 openSea(vec3 view, float dist) {
 vec2 p=here.xz;
 vec2 d=vec2(.13,.19)*second;
 vec3 ph=phase(p);
 float roll=sin(ph.x);
 float ripple=mist(p*vec2(2.2,7.)+d*5.+roll);
 float foam=mist(p*vec2(1.7,3.8)-d+ripple);
 vec3 slope=swell*amplitude*cos(ph);
 vec3 normal=normalize(vec3(-dot(slope,vec3(.52,-.78,1.26)),1.,-dot(slope,vec3(1.53,.7,3.7))));
 normal=normalize(normal+vec3(.31*(ripple-.5),0.,.9*(ripple-.5)+.22*(foam-.5)));
 float g=clamp(dot(normal,view),0.,1.);
 float glint=pow(max(0.,dot(reflect(-view,normal),uSunDir)),76.);
 float crest=smoothstep(.245,.53,here.y/max(.001,swell)-.13*roll+.19*(foam-.3));
 float sky=pow(1.-g,3.);
 vec3 c=mix(deep*.61,deep*1.63,ripple+.21*roll);
 c+=vec3(.018,.099,.09)*crest;
 c=mix(c,horizon,.075+sky*.51);
 c=mix(c,horizon*1.35,smoothstep(.81,.93,foam+.32*crest)*.91);
 return c+light*glint*1.7;
}
`;
