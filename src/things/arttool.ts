import {
	block, plate, post, rounds, solid, spun, type V,
} from "../algorithms/solid";
import { moved, partsOf, put } from "./kit/soft";
import { thing } from "./kit/thing";

/** Hand tools resting on the table. Tips to the left, broad faces upwards. */
export const arttool = thing({
	means: "A Renaissance artist's hand tool: a drawing compass, dividers, a chisel, a plastering trowel, a pouncing bag or a hand mirror",
	values: {
		kind: {
			means: "tool and working end",
			usual: "compass",
			of: ["compass","dividers","proportional","point","claw","flat","trowel","pounce","mirror"],
		},
		spread: {means:"angle between the two legs in degrees", usual:42, least:5, most:84},
		ratio: {means:"ratio of the longer to the shorter span of proportional dividers",usual:2,least:1.25,most:4},
	},
	make({kind,spread,ratio}){
		const wood=solid(), steel=solid(), brass=solid(), dark=solid(), cloth=solid(), glass=solid();
		let palm:V, at:V, about:number;
		if(kind==="compass"||kind==="dividers"||kind==="proportional"){
			// Both spans subtend the same angle. The screw runs through both leaves.
			const angle=spread*Math.PI/360;
			const short=kind==="proportional"?0.24/(1+ratio):0;
			const long=short ? 0.24-short : 0.194;
			const pivot=(long-short)*Math.cos(angle)/2;
			for(const side of [-1,1]){
				const y=0.011+side*0.003;
				const leg=(t:number):V=>[pivot-t*Math.cos(angle), y, side*t*Math.sin(angle)];
				const start=short ? -short+0.016 : 0;
				post(brass,leg(start),leg(long-0.035),[0.012,0.009],{sides:8,bevel:0.0006});
				const nib=side===1&&kind==="compass";
				post(nib?wood:steel,leg(long-0.037),leg(long-0.012),[0.0095,0.0065],{sides:10,bevel:0.0005});
				post(nib?dark:steel,leg(long-0.012),leg(long),[0.0065,0.0006],{sides:8,bevel:0});
				if(short)post(steel,leg(start),leg(-short),[0.009,0.0007],{sides:8,bevel:0});
			}
			if(!short)post(wood,[pivot,0.011,0],[pivot+0.043,0.011,0],[0.012,0.015],{sides:12});
			post(brass,[pivot,0,0],[pivot,0.022,0],[0.032,0.032],{sides:20});
			post(steel,[pivot,0.022,0],[pivot,0.026,0],[0.017,0.016],{sides:14,bevel:0.0006});
			block(dark,[pivot-0.006,0.026,-0.001],[pivot+0.006,0.0264,0.001],0);
			palm=[pivot,0.0264,0]; about=0.025; at=[0,0.011,0];
		}else if(kind==="pounce"){
			// A pleated linen bag kept shut by two turns of string.
			spun(cloth,rounds([[0,0],[0.033,0,0.008],[0.047,0.02,0.014],[0.041,0.048,0.01],[0.014,0.075,0.005],[0.014,0.095],[0.027,0.12],[0,0.116]]),24);
			for(let i=0;i<cloth.position.length;i+=3){
				const x=cloth.position[i]!,z=cloth.position[i+2]!;
				const fold=1+0.08*Math.cos(8*Math.atan2(x,z));
				cloth.position[i]=x*fold;cloth.position[i+2]=z*fold;
			}
			for(const y of [0.079,0.085])post(wood,[0,y,0],[0,y+0.006,0],[0.034,0.034]);
			palm=[0,0.085,0.017]; about=0.034; at=[0,0.035,0];
		}else if(kind==="mirror"){
			post(wood,[-0.047,0.012,0],[0.153,0.012,0],[0.018,0.024]);
			post(brass,[0.011,0.012,0],[0.033,0.012,0],[0.029,0.021]);
			put(brass,()=>spun(brass,rounds([[0,0],[0.069,0,0.004],[0.078,0.01,0.003],[0.076,0.02,0.002],[0.069,0.022],[0.066,0.017],[0,0.017]]),36),moved(-0.06,0,0));
			post(glass,[-0.06,0.017,0],[-0.06,0.019,0],[0.136,0.136],{sides:36,bevel:0.0003});
			palm=[0.088,0.023,0];about=0.022;at=[-0.06,0.019,0];
		}else if(kind==="trowel"){
			plate(steel,[[-0.13,-0.045],[0.13,-0.045],[0.13,0.045],[-0.13,0.045]],"y",[0,0.003]);
			block(dark,[-0.074,0.003,-0.008],[0.064,0.011,0.008]);
			post(dark,[-0.069,0.011,0],[-0.051,0.067,0],[0.013,0.012]);
			post(wood,[-0.055,0.068,0],[0.086,0.068,0],[0.028,0.034],{bevel:0.005});
			palm=[0.018,0.084,0];about=0.031;at=[0,0,0];
		}else{
			post(steel,[-0.064,0.013,0],[0.1,0.013,0],[0.015,0.02],{sides:8});
			post(dark,[0.092,0.013,0],[0.103,0.013,0],[0.024,0.026],{sides:12});
			post(wood,[-0.034,0.013,0],[0.052,0.013,0],[0.025,0.026],{sides:14,bevel:0.002});
			if(kind==="point")post(steel,[-0.064,0.013,0],[-0.104,0.013,0],[0.015,0.001],{bevel:0});
			else{
				const end=kind==="flat"?-0.104:-0.094;
				plate(steel,[[end,0.011],[-0.064,0.006],[-0.06,0.02],[end,0.015]],"z",[-0.014,0.014]);
				if(kind==="claw")for(let i=-2;i<=2;i++){
					const z=i*0.006;
					post(steel,[end,0.013,z],[-0.104,0.013,z],[0.0046,0.002],{sides:5,bevel:0});
				}
			}
			palm=[0.009,0.026,0];about=0.026;at=[-0.08,0.013,0];
		}
		return {parts:partsOf([["handle","walnut",wood],["metal","steel",steel],["fittings","brass",brass],["iron","black-steel",dark],["pouch","box-cloth",cloth],["reflection","mirror",glass]]),
			grips:{one:{palm, into:kind==="pounce"?[0,0,-1]:[0,-1,0],about}},
			uses:{show:{at}}};
	},
});
