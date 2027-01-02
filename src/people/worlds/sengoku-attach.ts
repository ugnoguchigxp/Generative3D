/** The rectangular patchwork and its two straps lie outside the crossed collar. */
import type {Fit} from "../wear-body";
import {charts,type Cloth} from "../wear-mesh";
import type {Torso} from "../wear-torso";

export function rakusu(cloth:Cloth,fit:Fit,{front}:Torso){
    const inside:[number,number,number]=[0,fit.y(1.22),0];
    for(const s of [-1,1]){
        let last:number[]=[];
        for(let i=0;i<=10;i++){
            const t=i/10;
            const row=[-1,0,1].map((u)=>{
                const x=s*(.086-.024*t+.014*u);
                const y=fit.y(1.467-.243*t);
                return cloth.add(front(x*fit.broad,y,.014+.004*(1-u*u)),charts.body,.18+.014*u,-.246*t,"torso");
            });
            if(i)cloth.band(last,row,inside);
            last=row;
        }
    }
    let last:number[]=[];
    for(let j=0;j<=6;j++){
        const down=j*.027;
        const row=Array.from({length:13},(_,i)=>{
            const x=(i-6)*.018;
            return cloth.add(front(x*fit.broad,fit.y(1.249-down+.004*(x/.108)**2),.023+down*.026),charts.body,x,-.025-down,"torso");
        });
        if(j)cloth.band(last,row,inside);
        last=row;
    }
}
