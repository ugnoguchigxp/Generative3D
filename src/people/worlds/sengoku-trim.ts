/** Embroidery laid out on the body and sleeve charts. The sides of the back meet at ±.486. */
import type {Detail,TopCut} from "../wear-kind";
import type {Inks} from "../wear-lines";
import {shade,type Pen,type Spot} from "../wear-paint";
import {sleeveEnd} from "../wear-sleeve";

type Pattern=(p:Pen,cut:TopCut,ink:Inks)=>void;
type Motif=(p:Pen,x:number,y:number,r:number,c:string)=>void;
const gold="#d9ae61",straw="#f8da91",rice="#f2e7c9",green="#376b55",violet="#59365c",red="#a53137",blue="#4a7780",ink="#251f2a";
const circle=(x:number,y:number,r:number,n=24)=> Array.from({length:n+1},(_,i):Spot=>[x+r*Math.sin(i*Math.PI*2/n),y+r*Math.cos(i*Math.PI*2/n)]);
function bar(p:Pen,y:number,colour:string,w:number){
    p.line([[-.5,y],[.5,y]],colour,w);
}
function blossom(n:number):Motif{
    return (p,x,y,r,c)=>{
        for(const [u,v] of circle(x,y,.56*r,n).slice(1))p.dot(u,v,.44*r,c);
        p.dot(x,y,.22*r,gold);
        p.dot(x,y,.075*r,ink);
    };
}
const ume=blossom(5), chrysanthemum=blossom(12);
const kiri:Motif=(p,x,y,r,c)=>{
    for(const d of [-1,0,1]){
        const u=x+d*r*.52;
        const a:Spot=[x,y-r*.56];
        const b:Spot=[u+d*r*.38,y-r*(d===0?.09:.25)];
        p.fold(a,b,.45*r,c,d*.24);
        p.fold(a,b,.33*r,c,-d*.29);
        p.line([a,[u,y+r*(d===0?.91:.66)]],c,r*.06);
        for(let j=0;j<(d===0?5:3);j++){
            p.dot(u+(j===0?0:j%2?-1:1)*r*.136,y+r*((d===0?.91:.66)-.22*Math.ceil(j/2)),.115*r,c);
        }
    }
};
const aoi:Motif=(p,x,y,r,c)=>{
    p.line(circle(x,y,r),c,.06*r);
    for(let i=0;i<3;i++){
        const angle=2*i*Math.PI/3;
        const at=(u:number,v:number):Spot=>[x+r*(u*Math.cos(angle)+v*Math.sin(angle)),y+r*(v*Math.cos(angle)-u*Math.sin(angle))];
        p.bent(at(.08,-.28),at(.64,-.42),at(.52,.48),c,.05*r);
        for(const s of [-1,1]) {
            p.dot(...at(s*.158,.54),r*.223,c);
            p.area([at(0,.04),at(.36*s,.43),at(0,.58)],c);
        }
        p.line([at(0,.2),at(0,.7)],green,.025*r);
    }
};
const hishi:Motif=(p,x,y,r,c)=>{
    for(const d of [-1,1])for(const [u,v] of [[x+d*.51*r,y],[x,y+d*.355*r]] as const)
        p.area([[u-.45*r,v],[u,v+.307*r],[u+.45*r,v],[u,v-.307*r]],c);
};
const crests=(mark:Motif):Pattern=>(p,cut,i)=>{
    const broad=cut.hem<.9;
    for(const x of [-.124,.124])mark(p,x,1.308,broad?.039:.034,i.trim);
    for(const x of [-.486,.486])mark(p,x,1.31,broad?.113:.057,i.trim);
    if(broad){
        bar(p,cut.hem+.022,i.trim,.009);
        bar(p,cut.hem+.046,i.trim,.003);
    }
};
const kikuKiri:Motif=(p,x,y,r)=>{
    kiri(p,x,y+.24*r,r*.73,"#794533");
    for(const s of [-1,1])chrysanthemum(p,x+s*r*.39,y-.43*r,.38*r,"#f5dfa4");
};
function arrowHem(p:Pen,y:number){
    bar(p,y+.092,green,.107);
    for(let i=-9;i<9;i++){
        const x=(i+.5)/18;
        p.line([[x,y+.008],[x,y+.202]],rice,.0028);
        for(const s of [-1,1])p.area([[x+s*.004,y+.051],[x+s*.022,y+.017],[x+s*.022,y+.154],[x+s*.004,y+.19]],rice);
    }
    bar(p,y+.009,gold,.006);
}
function paulownia(p:Pen,edge:number,top:number){
    bar(p,(top+edge)/2,rice,(top-edge)/1.75);
    for(let n=-5;n<=5;n++){
        const x=n*.095, dip=n%2?.024:.054;
        p.area([[x-.041,top+.006],[x-.026,top-dip],[x,top-dip-.02],[x+.026,top-dip],[x+.041,top+.006]],violet);
    }
    for(let row=0;row<3;row++)for(let col=-4;col<=4;col++){
        const x=col*.115+(row%2?.056:0);
        kiri(p,x,edge+.082+row*.128,.058,[green,blue,violet][(row+col+6)%3]!);
    }
    arrowHem(p,edge-.18);
}
function pine(p:Pen,x:number,y:number,scale:number,s:number){
    for(let i=0;i<3;i++){
        const u=x+s*i*.039*scale,v=y+i*.068*scale;
        p.line([[u,v],[u+s*.04*scale,v+.07*scale]],green,.004);
        for(const d of [-1,1])
            p.fold([u,v],[u+.09*d*scale,v+.055*scale],.021*scale,green,.15*d);
        if(i===2)for(const [a,b] of circle(u,v,.032*scale,4))ume(p,a,b,.023*scale,red);
    }
}
function wisteria(p:Pen,x:number,y:number,r:number){
    p.bent([x-r,y],[x,y-r*.24],[x+r,y+.01],gold,.004);
    for(let i=-1;i<=1;i++){
        const u=x+i*r*.44;
        p.fold([u,y],[u+.031,y+.037],.018,"#8ca782",.3);
        for(let k=0;k<6-Math.abs(i)*2;k++){
            const v=y-r*(.18+k*.25);
            p.dot(u+(-1)**k*.008,v,(.156-.013*k)*r,k%2?"#ceb7da":"#ede2e8");
        }
    }
}
function botanicals(flower:"ume"|"fuji"|"kasumi"):Pattern{
    return (p,cut,i)=>{
        for(const x of [-.44,-.285,-.13,.13,.285,.44]){
            for(let j=0;j<4;j++){
                const y=.27+j*.326+.09*Math.cos(21*x);
                if(flower==="fuji"){
                    p.line(circle(x,y,.082,6),shade(i.colour,.24),.002);
                    wisteria(p,x,y+.037,.076);
                }else if(flower==="ume")pine(p,x-.04*Math.sign(x),y-.069,.89,Math.sign(x));
                else{
                    for(let k=0;k<3;k++)p.line([[x-.052+.024*k,y-.07+.011*k],[x+.021+.021*k,y-.07+.011*k]],gold,.004);
                    kiri(p,x,y+.014,.056,kiriDye(j,x));
                }
            }
        }
        bar(p,cut.hem+.028,gold,.018);
        bar(p,cut.hem+.009,red,.006);
    };
}
const kiriDye=(j:number,x:number)=>(j+Math.round(x*6))%2?gold:rice;
const beast:Motif=(p,x,y,r,c)=>{
    const s=x<0?-1:1;
    const at=(u:number,v:number):Spot=>[x+s*r*u,y+r*v];
    // A stepped quadruped and a bird, facing one another in a woven lozenge.
    p.area([at(-.64,.04),at(.21,.04),at(.26,.44),at(.57,.44),at(.53,.18),at(.32,.18),at(.3,-.27),at(-.55,-.27)],c);
    for(const d of [-.45,.24])p.line([at(d,-.23),at(d-.09,-.41),at(d,-.54),at(d+.1,-.54)],c,.053*r);
    p.line([at(-.55,-.06),at(-.7,.31),at(-.55,.36)],c,.055*r);
    p.dot(...at(.42,.34),.04*r,ink);
    p.area([at(-.52,.72),at(-.14,.56),at(-.27,.85),at(.09,.46),at(-.26,.25)],blue);
};
const beasts:Pattern=(p,cut)=>{
    for(let i=-3;i<=3;i++)for(let j=0;j<3;j++){
        const x=i*.16,y=.735+j*.28;
        const diamond:Spot[]=[[x-.08,y],[x,y+.139],[x+.08,y],[x,y-.139],[x-.08,y]];
        p.area(diamond,(i+j)%2?rice:gold);
        p.line(diamond,ink,.008);
        p.line(diamond,blue,.003);
        beast(p,x,y,.086,(i+j)%2?red:ink);
    }
    for(const y of [cut.hem+.021,cut.hem+.048])bar(p,y,gold,.008);
};
const rakusu:Pattern=(p)=>{
    // Straps and patchwork share the unused chart below the hem.
    p.line([[.18,.003],[.18,-.251]],"#7c4827",.022);
    for(const x of [.169,.191])p.line([[x,.004],[x,-.25]],gold,.003);
    for(let j=0;j<12;j++)p.dot(.18,-.019*j,.004,gold);
    p.area([[-.12,0],[.12,0],[.12,-.212],[-.12,-.212]],"#70412b");
    for(let i=-2;i<=2;i++){
        const x=.038*i;
        for(const side of [-1,1]){
            const y=side<0?-.167:-.045;
            const end=i%2?-.083:-.123;
            const v=end+(side<0?-.004:.004);
            p.area([[x-.016,y],[x+.016,y],[x+.016,v],[x-.016,v]],gold);
            chrysanthemum(p,x,(y+v)/2,.011,"#975331");
        }
    }
    for(const y of [-.034,-.178])p.line([[-.101,y],[.101,y]],straw,.004);
};
function laces(p:Pen,y:number,c:string,n:number,span:number){
    for(let k=-n;k<n;k++){
        const x=(k+.5)*span/n;
        p.line([[x-.007,y],[x,y+.024],[x+.007,y]],c,.0038);
    }
}
const tosei:Pattern=(p,cut,i)=>{
    for(let j=0;j<7;j++){
        const y=cut.hem+.029+j*.051;
        bar(p,y,ink,.009);bar(p,y+.006,i.light,.003);
        laces(p,y+.009,i.trim,9,.485);
    }
    for(const s of [-1,1]){
        const x=s*.094;
        p.line([[x,1.461],[x,1.319]],ink,.024);
        p.line([[x,1.455],[x,1.336]],i.trim,.012);
        p.dot(x,1.338,.018,gold);
        p.dot(x,1.338,.009,ink);
    }
    bar(p,1.07,ink,.027);
    bar(p,1.07,i.trim,.011);
    bar(p,.54,i.colour,.058);
    bar(p,.514,ink,.004);
    bar(p,.521,i.light,.0025);
    laces(p,.532,i.trim,3,.1);
};
const fivePlate:Pattern=(p,_cut,i)=>{
    for(let j=0;j<5;j++){
        const x=j*.1944-.486;
        p.area([[x+.004,1.11],[x+.19,1.11],[x+.19,1.31],[x+.004,1.31]],i.colour);
        for(const y of [1.124,1.177,1.231,1.285]){
            p.dot(x+.014,y,.006,gold);p.dot(x+.18,y,.006,gold);
        }
        p.line([[x+.004,1.11],[x+.004,1.31]],i.light,.003);
    }
};
const iroiro:Pattern=(p)=>{
    for(let i=0;i<6;i++)laces(p,1.108+i*.051,[violet,red,ink][i%3]!,16,.48);
};
export const sengokuFronts:Partial<Record<Detail,Pattern>>={
    rakusu,tosei,fivePlate,iroiro,beasts,kiri:crests(kiri),kikyo:crests(ume),aoi:crests(aoi),hishi:crests(hishi),
    ume:botanicals("ume"),fuji:botanicals("fuji"),kasumi:botanicals("kasumi"),
    kikuKiri:crests(kikuKiri),
    yabusuma(p){paulownia(p,.72,1.218);for(const x of [-.37,-.119,.119,.37])kiri(p,x,1.311,.042,rice)},
    katami(p){
        for(let j=0;j<7;j++){
            const x=.132+.041*Math.sin(j);
            for(const s of [-1,1]){
                const y=.2+.178*j;
                if((j>3)===(s>0))pine(p,s*x,y-.04,.7,s);
                else{p.line(circle(s*x,y,.08,6),gold,.002);kiri(p,s*x,y,.072,violet)}
            }
        }
    },
    chihaya(p){
        for(const s of [-1,1]){
            p.line([[s*.146,1.405],[0,1.257],[s*.038,1.138]],red,.005);
            for(let i=0;i<11;i++)p.dot(s*(.092-.009*i),1.46-.017*i,.007,ink);
            for(let i=0;i<6;i++)p.dot(s*(.052+i*.016),1.047-.021*Math.cos(i),.008,gold);
        }
        p.dot(0,1.247,.039,gold);p.dot(0,1.247,.027,"#876433");p.dot(0,1.247,.012,straw);
    }
};
export const sengokuSleeves:Partial<Record<Detail,Pattern>>={
    tosei(p,_cut,i){
        for(let j=0;j<5;j++){
            const y=-.215+.042*j;
            bar(p,y,ink,.008);bar(p,y+.005,gold,.002);
            laces(p,y+.009,i.trim,5,.2);
        }
        for(let j=-6;j<7;j++){
            const x=j*.03;
            p.line([[x,-.312],[x,-.466]],ink,.009);
            p.line([[x+.005,-.312],[x+.005,-.466]],i.light,.0026);
        }
        for(const y of [-.316,-.452])bar(p,y,i.trim,.007);
    },
    iroiro(p){for(let j=0;j<5;j++)laces(p,-.205+.042*j,[violet,red][j%2]!,6,.2)},
    yabusuma(p,cut){bar(p,-sleeveEnd(cut.sleeve)+.043,green,.051);for(const x of [-.127,0,.127])kiri(p,x,-.182,.05,rice)},
    kikuKiri(p){for(const x of [-.1,.1])kikuKiri(p,x,-.18,.06,rice)},
    katami(p){for(const x of [-.12,0,.12])pine(p,x,-.315,.94,1)},
    ume(p){for(const x of [-.12,0,.12])pine(p,x,-.315,.94,1)},
    fuji(p){for(const x of [-.12,0,.12])wisteria(p,x,-.127,.083)},
    kasumi(p){for(const x of [-.12,0,.12])for(const y of [-.12,-.294])kiri(p,x,y,.052,gold)},
    chihaya(p,cut){bar(p,-sleeveEnd(cut.sleeve)+.012,red,.008)}
};
