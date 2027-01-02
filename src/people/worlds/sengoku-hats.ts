/** Helmet fittings in metres from the top of the bowl, facing +z. */
import { add, type P, type Skull } from "../hair-head";
import type { Solids } from "../hair-mesh";
import type { Shape } from "../hat-shapes";
import { kabuto, neckGuard, trim } from "./kabuto";

const black="#28252b", gold="#e2b45e", lacquer="#a0382b", ivory="#eee2c4";
type Finish=NonNullable<Shape["finish"]>;
type Station=[x:number,y:number,z:number,width:number];
type Blade=(path:Station[],strip?:number,depth?:number)=>void;

// A folded plate has a ridge down the front and the back. A hair lock would turn
// edge-on when its axis runs radially away from the helmet.
function fittings(all:Solids,skull:Skull,top:P): Blade {
    return (path,strip=1,depth=.008)=>{
        const points:P[]=[],faces:number[]=[];
        path.forEach(([x,y,z,width],i)=>{
            const prev=path[Math.max(0,i-1)]!,next=path[Math.min(i+1,path.length-1)]!;
            const dx=next[0]-prev[0],dy=next[1]-prev[1];
            const scale=width/(2*Math.hypot(dx,dy));
            const r=Math.min(depth,width)*.5;
            for(const [u,v,h] of [[dy*scale,-dx*scale,0],[0,0,r],[-dy*scale,dx*scale,0],[0,0,-r]] as const)
                points.push(add(top,[x+u,y+v,z+h],skull.big));
            if(!i)return;
            for(let k=0;k<4;k++){
                const a=4*i-4+k,b=4*i-4+(k+1)%4;
                faces.push(a,a+4,b,b,a+4,b+4);
            }
        });
        const n=points.length-4;
        faces.push(0,1,2,0,2,3,n,n+2,n+1,n,n+3,n+2);
        all.plain(points,faces,points.flatMap(()=>[.032+.06*strip,.22]),points.map(()=>.52));
    };
}
type Crest=(blade:Blade,band:ReturnType<typeof trim>)=>void;
function helmet(label:string,crest?:Crest,extra:Partial<Shape>={},rise=0):Shape{
    const finish:Finish=(all,skull,tip)=>{
 const top=add(tip,[0,-rise,extra.lean??0],skull.big);
        neckGuard(all,skull,top);
        const band=trim(all,skull,top);
        // Riveted ends and short cross-laces on the five rows of the neck guard.
        for(let j=0;j<11;j++){
            const a=1.27+.373*j;
            const lace=(i:number,d:number):P=>{
                const r=.13+i*.011;
                return [r*Math.sin(a+d),-.117-.021*i+.015*Math.cos(a),(r+.012)*Math.cos(a+d)];
            };
            for(let i=0;i<4;i++)
                for(const s of [-1,1])band([lace(i,-s*.038),lace(i+.5,0),lace(i+1,s*.038)],.004,.005,0);
        }
        crest?.(fittings(all,skull,top),band);
    };
    return {...kabuto,label,finish,accents:[lacquer,gold,ivory,black],...extra};
}

const barin:Crest=(blade,band)=>{
    // The 29 leaves spring from one socket behind the head.
    band([[0,-.18,-.166],[0,-.105,-.151],[0,-.023,-.146]],.044,.03,1);
    for(let i=-14;i<=14;i++){
        const a=i*.104;
        const reach=.41-.063*(i/14)**2;
        const leaf=(t:number,w:number):Station=>[t*reach*Math.sin(a),-.107+t*reach*Math.cos(a),-.16-.045*t*t,w];
        blade([leaf(.02,.004),leaf(.4,.014),leaf(.7,.021),leaf(1,.0006)],1);
    }
};
const moon:Crest=(blade)=>{
    // One arm of the crescent is much longer than the other.
    blade(Array.from({length:41},(_,i):Station=>{
        const t=i/40;
        const x=-.31+.51*t;
        return [x,-.084+1.69*x*x+.09*x,.146-.19*x*x,.001+.042*Math.sin(Math.PI*t)];
    }));
};
const fern:Crest=(blade)=>{
    for(const s of [-1,1]){
        const stem=(t:number,w:number):Station=>[s*(.112*t+.046*t*t),-.09+.255*t-.04*t*t,.149-.053*t*t,w];
        blade([stem(0,.017),stem(.5,.011),stem(1,.002)]);
        for(let k=1;k<=10;k++){
            const t=k/11,[x,y,z]=stem(t,0);
            for(const d of [-1,1]){
                const length=.014+.032*Math.sin(Math.PI*t);
                blade([[x,y,z,.006],[x+s*d*length*.6,y+length*(d<0?.68:.06),z,.017],[x+s*d*length,y+length*(d<0?1.27:.28),z-.006,.001]]);
            }
        }
    }
};
const antlers: Crest=(blade)=>{
    for(const s of [-1,1]){
        blade([[s*.076,-.09,.028,.032],[s*.122,-.037,.025,.033],[s*.154,.026,.012,.025],[s*.148,.107,-.012,.018],[s*.183,.181,-.052,.002]],2,.027);
        blade([[s*.118,-.034,.026,.021],[s*.181,-.016,.057,.013],[s*.215,.031,.075,.002]],2,.015);
        blade([[s*.153,.025,.012,.019],[s*.108,.075,.021,.009],[s*.094,.122,.026,.002]],2);
        blade([[s*.148,.092,-.01,.012],[s*.189,.119,-.01,.009],[s*.208,.159,-.018,.002]],2);
    }
};
const coins:Crest=(blade,band)=>{
    antlers(blade,band);
    for(const x of [-.042,0,.042])for(const y of [-.083,-.042]){
        const ring=Array.from({length:21},(_,i):Station=>{
            const a=(i-.5)*Math.PI/10;
            return [x+.013*Math.cos(a),y+.013*Math.sin(a),.145,.013];
        });
        blade(ring);
    }
};
const mane:Crest=(blade,band)=>{
    // The white mane is a later pictorial convention.
    for(let j=-18;j<=18;j++){
        const a=Math.PI+j*.119;
        const tuft=(r:number,y:number):P=>[Math.sin(a)*r,y,Math.cos(a)*r];
        band([tuft(.012,0),tuft(.068,-.004),tuft(.113,-.045),tuft(.146,-.108),tuft(.168,-.184+.018*Math.cos(j*7))],.033,.028,2);
    }
    for(const s of [-1,1]){
        blade([[0,-.096,.14,.031],[s*.075,-.055,.132,.043],[s*.129,.018,.118,.036],[s*.16,.107,.086,.001]]);
        blade([[s*.065,-.067,.135,.017],[s*.079,.017,.123,.026],[s*.067,.058,.115,.001]]);
    }
};
const rays:Crest=(blade)=>{
    // A small winged silhouette above the brow, after the Iizuna figure.
    for(const s of [-1,1])for(let i=0;i<4;i++)
        blade([[0,-.049,.144,.018],[s*.052,-.028+i*.014,.139,.022],[s*(.092-.006*i),-.023+.024*i,.114,.001]]);
    blade([[0,-.095,.145,.021],[0,-.06,.15,.054],[0,-.032,.15,.024],[0,-.008,.15,.038],[0,.03,.146,.001]]);
};
// The upper four strokes, cover, heart and crossed feet of 愛 form a single pierced plate.
const love:Crest=(blade)=>{
    const strokes:number[][][]=[
        [[-5,9],[0,9.8],[5,11]], [[-4,9],[-3,7]], [[0,9.5],[.5,7]], [[4,10],[3,7]],
        [[-6,5],[-5.6,7],[5.7,7],[5,5]],
        [[-3.5,6.5],[-4.4,4]], [[-1.8,7],[-1.8,4.7],[1.8,4.3],[2.2,5.4]], [[0,6.8],[.9,5.7]], [[3.2,6.2],[4.5,4]],
        [[-1,4.8],[-3,2],[-5.3,1]], [[-2.7,2.7],[3.1,2.7],[1,.4],[-1,-.9],[-5.6,-2.3]], [[-2.5,2.6],[.5,-.5],[5.6,-2.4]],
        [[0,-.6],[0,-5]]
    ];
    for(const stroke of strokes)blade(stroke.map(([x,y])=>[x!*.011,y!*.011-.025,.139,.012]));
};
const horns:Crest=(blade)=>{
    for(const s of [-1,1])blade([[.08*s,-.082,.04,.019],[.139*s,-.004,.032,.045],[.162*s,.108,.023,.031],[.144*s,.211,0,.002]]);
};
const snakeEye:Crest=(blade)=>{
    blade(Array.from({length:33},(_,i):Station=>[.038*Math.cos(i*Math.PI/16),.034+.038*Math.sin(i*Math.PI/16),.078,.032]));
};

export const sengokuHats={
    goldZunari:helmet("金溜塗の頭形兜",undefined,{ribs:false,button:false,accents:[black,gold,ivory,"#b48743"]}),
    deerKabuto:helmet("黒い鹿角の脇立の兜",antlers,{accents:["#645244",gold,"#31282b",black]}),
    aiKabuto:helmet("愛の字の前立の兜",love),
    tensukiKabuto:helmet("金の天衝脇立付兜",horns,{ribs:false,accents:["#37324a",gold,ivory,lacquer]}),
    eboshiKabuto:helmet("蛇目紋長烏帽子形兜",snakeEye,{lean:.097,ribs:false,button:false,crown:[[.02,1.12],[.086,1.08],[.158,.87],[.285,.51],[.396,.2],[.431,0]]},.284),
    namazuoKabuto:helmet("金の鯰尾形兜",undefined,{lean:.082,ribs:false,button:false,crown:[[.02,1.12],[.1,1.11],[.181,.72],[.264,.41],[.327,.18],[.345,0]]},.198),

    rikyuZukin:{
        label:"折り返しのある利休頭巾",weave:"felt",sits:[62,83,101],even:true,lean:.026,tilt:.082,dent:.015,
        ribbon:.034,corners:[.065,.006],crown:[[.03,1.04],[.037,1.1],[.084,1.13],[.112,1.02],[.127,.87],[.134,.5],[.135,0]],
        finish(all,skull,top){
            const band=trim(all,skull,top);
            for(const s of [-1,1])
                band([[s*.027,-.008,-.079],[s*.045,-.06,-.096],[s*.054,-.122,-.091],[s*.061,-.197,-.076]],.049,.012);
        },
    },
    barinKabuto:helmet("金の馬藺後立付兜",barin),
    crescentKabuto:helmet("弦月の前立の筋兜",moon,{accents:["#574332",gold,ivory,black]}),
    shidaKabuto:helmet("歯朶の前立の兜",fern,{ribs:false,button:false,corners:[.115,.011],dent:.018}),
    gosuKabuto:helmet("朱塗合子形兜",undefined,{
        button:false,ribs:false,accents:["#453237",gold,ivory,black],
        crown:[[.014,1.12],[.039,1.29],[.056,1.31],[.06,1.25],[.065,1.37],[.075,1.37],[.081,1.26],[.113,1.1],[.137,.69],[.147,0]]}),
    rokkaKabuto:helmet("鹿角脇立と六連銭の兜",coins,{accents:["#582934",gold,"#c8a373",lacquer]}),
    maneKabuto:helmet("白毛の兜",mane),
    iizunaKabuto:helmet("飯綱の前立の兜",rays,{accents:["#784867",gold,ivory,black]}),
    momonariKabuto:helmet("桃形兜",undefined,{ribs:false,button:false,lean:.014,crown:[[.024,1.13],[.079,1.04],[.116,.75],[.146,.32],[.175,0]]},.028),
} satisfies Record<string,Shape>;
