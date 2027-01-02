/** Hair drawn back from the temples, either folded onto the shaved crown or pinned in a loop. */
import type { Hairdo } from "../hair";
import { cuts, grown, tight } from "../hair-cuts";
import { add, dirOf, type P, type Skull } from "../hair-head";
import type { Solids } from "../hair-mesh";
import type { Shape } from "../hat-shapes";

import {sengokuHats} from "./sengoku-hats";

export const campHats = {
 ...sengokuHats,
	sandogasa: {
		label: "旅の三度笠",
		weave: "straw",
		sits: [56, 68, 80],
		crown: { kind: "rounded", radius: 0.21, drop: 0.102 },
	},
	jingasa: {
		label: "足軽の陣笠",
		weave: "bronze",
		sits: [54, 64, 77],
		crown: { kind: "iron", radius: 0.164, drop: 0.11 },
	},
} satisfies Record<string, Shape>;

function chonmage(all: Solids, skull: Skull, how: Hairdo) {
	// Keep the crown bare. Sweep the locks from just above the ears to the root of the folded tail.
	for (const side of [-1, 1]) {
		for (let i = 0; i < 13; i++) {
			const path = Array.from({ length: 13 }, (_, j) => {
				const t = j / 12;
				const round = side * (57 + 10 * i + (122 - 10 * i) * t);
				return skull.at(
					dirOf(
						78 + 3 * i - (38 + 3 * i) * t - 10 * Math.sin(t * Math.PI),
						round,
					),
					0.005,
				);
			});
			all.lock(path, {
				wide: 0.031,
				thick: 0.012,
				strip: i,
				root: 0.42,
				full: 5,
				line: 0.24,
			});
		}
	}
	if (how.hat !== "none" && how.hat !== "headband") return;
	const top = skull.at(dirOf(0, 0), 0);
	if (how.kind === "futatsuori") {
        // The queue doubles back on itself above the nape, higher and shorter than the Edo fold.
        for(let i=-3; i<=3; i++){
            const path: P[] = [skull.at(dirOf(53,180),.007),skull.at(dirOf(36,180),.012)];
            for (const [y,z] of [[.008,-.061],[.039,-.047],[.054,-.023],[.055,-.009],[.045,.001],[.033,-.007],[.019,-.044]] as const)
                path.push(add(top,[i*.004,y,z],skull.big));
            all.lock(path,{wide:.013,thick:.016,root:1,full:18,strip:i+3,line:.26});
        }
        return;
    }
    for (let i = -2; i <= 2; i++) {
		const path: P[] = [
			skull.at(dirOf(48, 180), 0.006),
			skull.at(dirOf(35, 180), 0.013),
			add(top, [i * 0.003, 0.009, -0.066], skull.big),
			add(top, [i * 0.004, 0.016, -0.058], skull.big),
			add(top, [i * 0.005, 0.017, -0.026], skull.big),
			add(top, [i * 0.006, 0.012, 0.006], skull.big),
			add(top, [i * 0.007, 0.007, 0.034 + how.long * 0.008], skull.big),
		];
		all.lock(path, {
			wide: 0.015,
			thick: 0.022,
			strip: i + 2,
			root: 1,
			full: 12,
			line: 0.45,
		});
	}
}
function shimada(all: Solids, skull: Skull, how: Hairdo, next: () => number) {
	grown(
		all,
		skull,
		how,
		{ ...tight, lift: [19, 20, 28, 24], past: [2, 14, 8], peak: true },
		next,
	);
	if (how.hat !== "none") return;
	const top = skull.at(dirOf(0, 0), 0);
	for (let i = -4; i <= 4; i++) {
		const path = Array.from({ length: 21 }, (_, j) => {
			const a = (j / 20) * Math.PI * 2;
			return add(
				top,
				[
					i * (0.007 + 0.002 * Math.sin(a)),
					0.031 - 0.026 * Math.cos(a) + 0.01 * Math.sin(a),
					-0.035 + 0.048 * Math.sin(a),
				],
				skull.big,
			);
		});
		all.lock(path, {
			wide: 0.024,
			thick: 0.032,
			strip: i + 4,
			root: 1,
			full: 10,
			line: 0.36,
		});
	}
}
// Straight hair down the back. The shorter temple locks stop at the jaw.
function binsogi(all: Solids, skull: Skull, how: Hairdo, next: () => number) {
    grown(all,skull,how,{...cuts.long, lift:[12,10,16,18], frame:[73,94], flare:10, tuft:[16,20],sheet:undefined},next);
    for(const side of [-1,1]) for(let i=0;i<5;i++){
        const path=[44,53,65,78,90].map(d=>skull.at(dirOf(d,side*(43+i*4)),.012));
        const [x,y,z]=path.at(-1)!;
        const low=skull.chin+(.023+i*.002)*skull.big;
        for(const t of [.32,.65,.94,1]){
            path.push([x+side*.008*t,y+(low-y)*t,z+.015*t]);
        }
        all.lock(path,{wide:.019,thick:.012,strip:i,root:.5,full:38,line:.25});
    }
}
export const edoHair = { chonmage, shimada, futatsuori:chonmage, binsogi };
