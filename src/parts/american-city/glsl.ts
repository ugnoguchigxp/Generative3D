/** The NYC meshes carry window counts in uv and the four edges of the glass in aWindow. */
import { stuffs, type Stuff } from "../../algorithms/nyc";
import { stuffs as house } from "../../algorithms/house/stuffs";
import { builtFragment } from "../grounds/built";
import { lampsGlsl } from "../grounds/lamps";
const colours: Record<Stuff, string> = {
	smoked: "524748",
	grey: "52616b",
	blue: "618199",
	pale: "81939c",
	shop: "526365",
	bronze: "706055",
	aluminium: "a4a9a9",
	granite: "93857a",
	brick: "98664d",
	concrete: "9b9994",
	limestone: "bab1a2",
	slab: "b5b1a6",
	steel: "616769",
	roof: "646562",
	timber: "775c43",
	paving: "98928b",
};
const palette = stuffs
	.map(
		(name) =>
			"vec3(" +
			[0, 2, 4]
				.map((k) =>
					(parseInt(colours[name].slice(k, k + 2), 16) / 255).toFixed(3),
				)
				.join(",") +
			")",
	)
	.join(", ");
export const blockVertex = /* glsl */ `
attribute vec4 aWall;
attribute vec4 aWindow;
varying vec3 at, n;
varying vec2 cell;
varying vec4 wall, pane;
void main(){
 at=position; n=normal; cell=uv; wall=aWall; pane=aWindow;
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`;
export const blockFragment = (light: string) => /* glsl */ `
${light}
${lampsGlsl}
varying vec3 at, n;
varying vec2 cell;
varying vec4 wall, pane;
const vec3 tones[${stuffs.length}]=vec3[](${palette});
// Project the ray through a pane into a room. Office partitions span several bays.
vec3 insideRoom(vec2 grid, vec2 direction, float facing, float seed, bool office, float night){
 float bays=office?3.:1.;
 vec3 halfSize=office?vec3(2.31,1.79,6.2):vec3(1.4,1.49,4.2);
 vec2 id=vec2(floor(grid.x/bays),floor(grid.y));
 float own=hash(vec3(id,seed));
 float style=hash(vec3(id.yx,seed+2.16));
 vec3 origin=vec3((fract(vec2(grid.x/bays,grid.y))-.5)*2.*halfSize.xy,0.);
 vec3 ray=vec3(direction,max(.002,facing));
 vec3 times=(halfSize-origin*sign(ray))/max(abs(ray),vec3(.0001));
 vec3 hit=origin+ray*min(times.x,min(times.y,times.z));
 vec3 q=hit/halfSize;
 float lightOn=smoothstep(.565,.61,own);
 float lamp=lightOn*(.11+1.04*night);
 vec3 tint=mix(vec3(1.,.68,.38),vec3(.96,.89,.72),style);
 if(office)tint=mix(tint,vec3(.71,.83,.96),.44*style);
 float light=.44;
 if(times.y<min(times.x,times.z)){
  if(ray.y>0.){
   vec2 grid=abs(fract(hit.xz/vec2(1.13,1.37))-.5);
   light=.58-.18*step(.48,max(grid.x,grid.y));
   vec2 ceiling=abs(fract(hit.xz/vec2(2.26,2.74))-.5);
   float strip=1.-smoothstep(.94,1.02,max(ceiling.x*3.3,ceiling.y*11.));
   if(!office)strip=1.-smoothstep(.27,.36,length(hit.xz-vec2(0.,2.)));
   light+=strip*(.78+lightOn*1.12);
  }else light=.132;
 }else{
  float along=times.x<times.z?q.z*2.-1.:q.x;
  light=times.x<times.z?.36:.55;
  // Shelving, a partition and a dark frame along the back wall.
  float frame=max(abs(along+.33),abs(q.y-.03)*1.19);
  if(frame<.415)light*=frame>.36?.24:.54+.22*style;
  if(q.y<-.24)light*=.45;
  if(along>.34 && along<.77 && q.y<.54)light*=.29+.23*step(.15,fract(q.y*3.8));
 }
 return light*tint*(.12*(1.-night)+lamp)*(.9+.1*q.y);
}
vec3 reflectedBlock(vec3 ray,float along,vec2 tangent,vec3 sky,float dist){
 float depth=25./max(dot(n,ray),.15);
 vec2 across=vec2(along+dot(ray.xz,tangent)*depth,at.y+ray.y*depth);
 float block=floor(across.x/19.);
 float shade=hash(vec3(block,n.x,n.z));
 float height=15.+floor(7.*shade)*3.2;
 float silhouette=1.-smoothstep(height-.2,height+.2,across.y);
 vec2 open=abs(fract(across/vec2(2.74,3.2))-.5);
 float window=1.-smoothstep(.28,.34,max(open.x,open.y));
 vec3 city=mix(vec3(.41,.28,.21),vec3(.37,.395,.43),shade)*(.55-.32*window);
 return mix(sky,city*(1.-.86*uNight),silhouette*(1.-smoothstep(50.,125.,dist)));
}
float seams(vec2 q,vec2 pixels,vec2 width){
 vec2 d=.5-abs(fract(q)-.5);
 vec2 edge=1.-smoothstep(width-pixels,width+pixels,d);
 edge*=1.-smoothstep(vec2(.22),vec2(.56),pixels);
 return max(edge.x,edge.y);
}
// Panels remain opaque at a lot line, even high above a shorter neighbour.
vec3 serviceWall(vec3 base,vec2 pixel){
 vec2 size=vec2(3.2,pane.w);
 vec2 grid=(cell-vec2(0.,pane.z))/size;
 vec2 px=pixel/size;
 vec2 p=abs(fract(grid)-.5);
 float rain=noise2(cell*vec2(2.45,.065));
 float recess=smoothstep(.35-px.x,.35+px.x,p.x);
 float cap=smoothstep(.39-px.y,.39+px.y,p.y);
 float edge=seams(grid,px,vec2(.038,.027));
 float tone=hash(vec3(floor(grid),wall.z));
 float channel=step(.66,fract(floor(grid.x)*.33333+wall.z));
 float vent=(1.-smoothstep(.29-px.x,.29+px.x,p.x))
           *(1.-smoothstep(.245-px.y,.245+px.y,p.y));
 float louvre=.41+.21*smoothstep(.29,.54,fract(at.y*6.4))*(1.-smoothstep(.028,.14,pixel.y));
 float wash=.8+.095*tone+.18*rain+.11*recess+.08*cap-.24*edge;
 return base*wash*mix(1.-.16*channel,louvre,channel*vent);
}
void main(){
 vec3 ray=cameraPosition-at;
 float dist=length(ray);
 vec3 view=ray/dist;
 vec2 tangent=vec2(n.z,-n.x);
 float along=dot(at.xz,tangent);
 vec2 facade=vec2(along,at.y);
 vec2 pixel=max(fwidth(facade)*.62,.0001);
 vec2 p=fract(cell);
 vec2 px=clamp(fwidth(cell)*.65,vec2(.001),vec2(.4));
 vec2 border=vec2(.5*pane.y-abs(p.x-.5),min(p.y-pane.z,pane.w-p.y));
 int stuff=int(wall.x+.5);
 bool bay=pane.y>.01;
 vec3 base=tones[stuff]*wall.y;
 vec3 fall=litWith(n,shadowAt(at,n))*mix(.43,1.,wall.w)+lampsOn(at,n);
 float glass=0.;
 if(bay){
  vec2 inside=smoothstep(-px,px,border);
  glass=inside.x*inside.y;
  base*=.82+.18*p.y;
 }
 if(stuff<=4)glass=1.;
 if(stuff==8){
  vec2 size=vec2(.233,.081);
  vec2 uv=facade/size;
  uv.x+=.5*mod(floor(uv.y),2.);
  float mortar=seams(uv,pixel/size,vec2(.024,.058));
  float brick=hash(vec3(floor(uv),wall.z));
  float patina=noise2(facade*.35);
  base=mix(vec3(.395,.236,.189),vec3(.675,.423,.284),wall.z)*wall.y;
  base*=.83+.29*patina+.22*(brick-.5)*(1.-smoothstep(.025,.125,pixel.y));
  base=mix(base,vec3(.67,.6,.53),mortar*.59);
 }else if(stuff==13){
  vec2 q=at.xz/vec2(1.,3.15);
  base*=.77+.23*noise2(at.xz*.68)+.13*noise2(at.xz*.087)-.21*seams(q,max(fwidth(q),.001),vec2(.022,.009));
 }else if(stuff>=7 && stuff<=11){
  vec2 size=vec2(1.57,.86);
  base*=.96+.08*noise2(facade*2.)-.22*seams(facade/size,pixel/size,vec2(.006,.011));
 }else if(stuff==6){
  base*=.83+.2*abs(view.x)+.14*step(.024,fract(at.y*1.7));
 }
 if(stuff==5 && wall.z<0.)base=vec3(.23,.455,.394)*(.82+.32*noise2(facade*.57));
 if(stuff>=7 && stuff<=11 && abs(n.y)<.1){
  float runoff=noise2(facade*vec2(4.2,.33));
  float damp=fbm2(facade*vec2(.29,.18)+wall.z);
  base*=1.-.24*smoothstep(.46,.81,damp)*(.36+.9*runoff);
 }
 if(pane.y<-.5){
  if(pane.y> -1.5)base=serviceWall(base,pixel);
  else if(pane.y> -2.5){
   float r=length(cell);
   float spokes=abs(sin(atan(cell.y,cell.x+.0001)*4.));
   float fan=1.-smoothstep(.15,.245,spokes);
   float wire=step(.77,fract(r*9.));
   base*=mix(1.,.21+.6*fan+.22*wire,step(.14,r)*step(r,.844));
  }else{
   float screen=step(.18,cell.x)*step(cell.x,2.42)*step(.21,at.y-pane.z)*step(at.y-pane.z,2.09);
   base*=mix(1.,.27+.3*step(.55,fract(at.y*6.)),screen);
  }
 }
 vec3 colour=base*fall;
 if(bay || stuff==4){
  bool office=pane.y>.815;
  float facing=max(0.,dot(n,view));
  vec3 back=reflect(-view,n);
  float own=hash(vec3(floor(cell),wall.z));
  vec3 sky=skyAt(normalize(vec3(back.x,abs(back.y)+.03,back.z)));
  vec3 reflected=reflectedBlock(back,along,tangent,sky,dist);
  float sheen=.26+.43*pow(1.-facing,3.)+.14*max(back.y,0.);
  vec3 tint=tones[bay?int(pane.x+.5):stuff];
  vec3 room=insideRoom(cell,vec2(-dot(view.xz,tangent),-view.y),facing,wall.z,office,uNight);
  if(bay){
   vec2 q=vec2((p.x-.5)/pane.y+.5,(p.y-pane.z)/(pane.w-pane.z));
   // Blinds hang from the lintel. Their height and the room lighting are independent.
   float lowered=hash(vec3(floor(cell),wall.z+8.51));
   float blind=smoothstep(1.-.77*lowered-px.y,1.-.77*lowered+px.y,q.y)*step(.54,lowered);
   float slat=smoothstep(.12,.31,fract(at.y*16.))*(1.-smoothstep(.011,.044,pixel.y));
   float curtain=smoothstep(.32,.38,abs(q.x-.5))*step(.35,own);
   if(!office)blind=max(blind,curtain*.78);
   vec3 fabric=mix(vec3(.49,.51,.48),vec3(.72,.62,.47),own)*(.815+.185*slat);
   room=mix(room,room*.51+fabric*(fall*.43+.17*uNight*step(.68,own)),blind);
   // A narrow metal sash and the shaded reveal remain readable against a lit room.
   vec2 edge=smoothstep(vec2(.016)-px,vec2(.03)+px,border);
   float transom=office?.765:.46;
   float rail=smoothstep(.008-px.y,.013+px.y,abs(q.y-transom));
   if(!office)rail*=smoothstep(.008-px.x,.017+px.x,abs(q.x-.5));
   float frame=mix(.31,1.,edge.x*edge.y*rail);
   vec3 paneColour=room+reflected*sheen*(.83+.22*own)+tint*fall*(.19+.11*own);
   colour=mix(colour,paneColour*frame,glass);
  }else{
   float stripe=1.-smoothstep(.02,.13,abs(at.y-2.67));
   colour=tint*fall*.33+reflected*sheen+vec3(.31,.245,.165)*(.18+uNight)*stripe;
  }
 }
 gl_FragColor=vec4(fogged(colour,dist,view),1.);
}`;

/** Local staining uses world coordinates, so a drain cut or a split in the paving never restarts the pattern. */
export const streetFragment = (light: string, overhead: string) => /* glsl */ `
#define main builtMain
${builtFragment(light, overhead)}
#undef main
void main(){
 builtMain();
 int kind=int(vStuff.x);
 float px=max(fwidth(vWorld.x),fwidth(vWorld.z));
 float nearBy=1.-smoothstep(28.,66.,distance(cameraPosition,vWorld));
 if(kind==${house.indexOf("paving")} && nearBy>0.){
  vec2 p=vWorld.xz;
  float grit=fbm2(p*3.3);
  float stain=smoothstep(.46,.8,fbm2(p*.74)+.38*(grit-.5));
  vec2 slab=vGrain/vec2(.9,.6);
  slab.x+=.5*mod(floor(slab.y),2.);
  float old=hash(vec3(floor(slab),13.));
  vec2 cell=fract(slab)-.5;
  float cut=abs(cell.x+.55*cell.y+(grit-.5)*.49+.18*old);
  float crack=step(.923,old)*(1.-smoothstep(.003,.013+px,cut))*(1.-smoothstep(.008,.032,px));
  float spots=smoothstep(.75,.93,noise2(p*18.))*(1.-smoothstep(.012,.05,px));
  gl_FragColor.rgb*=1.-nearBy*(.215*stain+.12*spots+.39*crack+.08*step(.81,old));
 }
 if(kind==${house.indexOf("brick")}||kind==${house.indexOf("concrete")}){
  vec2 p=vec2(dot(vWorld.xz,vec2(vNormal.z,-vNormal.x)),vWorld.y);
  float streak=fbm2(p*vec2(2.67,.29));
  gl_FragColor.rgb*=1.-nearBy*.24*smoothstep(.47,.78,streak);
 }
 if(kind==${house.indexOf("lamp")} && vTint.g>vTint.r*2.)gl_FragColor.rgb*=vec3(.24,.89,.56);
}`;

/** Woven scrim stays translucent in the distance, where individual strands no longer resolve. */
export const netFragment = (light: string) => /* glsl */ `
${light}
varying vec3 vWorld, vNormal, vTint;
void main(){
 vec3 ray=cameraPosition-vWorld;
 vec3 view=normalize(ray);
 vec3 n=normalize(vNormal);
 vec2 uv=vec2(vWorld.x,vWorld.y+vWorld.z*.66);
 vec2 p=uv*38.;
 float thread=smoothstep(.34,.47,max(abs(fract(p.x)-.5),abs(fract(p.y)-.5)));
 float weave=mix(thread,.32,smoothstep(.21,.71,length(fwidth(p))));
 float folds=noise2(uv*vec2(3.8,.52));
 vec3 net=vTint*(.69+.67*folds)*litWith(n,shadowAt(vWorld,n));
 float alpha=.28+.29*weave+.09*folds+.29*(1.-abs(dot(n,view)));
 gl_FragColor=vec4(fogged(net,length(ray),view),alpha);
}`;

export const furnitureVertex = /* glsl */ `
attribute vec4 aPaint;
attribute vec4 aLook;
varying vec3 at, n, paint;
varying float openAir, glow;
void main(){
 at=(instanceMatrix*vec4(position,1.)).xyz;
 n=mat3(instanceMatrix)*normal;
 paint=mix(aPaint.rgb,vec3(.22,.255,.24),aPaint.w);
 openAir=aLook.y; glow=fract(aLook.x);
 #ifdef TRAFFIC
 if(glow>.5){
 bool avenue=abs(instanceMatrix[2].z)>.5;
 bool on=avenue==(position.y<.4);
 glow=on?1.:0.;
 if(!on)paint*=.21;
 }
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
}`;
export const furnitureFragment = (light: string) => /* glsl */ `
${light}
${lampsGlsl}
varying vec3 at,n,paint;
varying float openAir,glow;
void main(){
 vec3 normal_=normalize(n);
 vec3 ray=cameraPosition-at;
 vec3 view=normalize(ray);
 vec3 colour=paint*mix(.4,1.,openAir)*(litWith(normal_,shadowAt(at,normal_))+lampsOn(at,normal_));
 colour+=paint*glow*1.26;
 gl_FragColor=vec4(fogged(colour,length(ray),view),1.);
}`;
