/** The sounds of the film: the electric ones written here for Csound, others by Csound Studio, and from the tales' own recordings what it has none of (paper, pens, feet, people). */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { cut } from "../../sound/cut";
import { around, once } from "../../sound/kinds";
import { out, work } from "./voices";

const [studio, ...wanted] = process.argv.slice(2);
if (!studio) throw new Error("Csound Studio の場所を指定してください");
const { effect } = await import(resolve(studio, "src/run.ts"));
const { finished } = await import(resolve(studio, "src/finish.ts"));
const { csound, run, root } = await import(resolve(studio, "src/tools.ts"));
const folder = join(work, "fx");
await mkdir(folder, { recursive: true });
await mkdir(out, { recursive: true });

/** Instruments that only this film has. `Hiss`, `Pink`, `Ring`, `Burst` and `Send` are those of the studio. */
const orc = /* csound */ `
instr coil ; long arcs from a coil: thousands of snaps, thick where one jumps, with a rasp of the mains in it
  kUp rspline 0, 1, 0.9, 3.4
  kTo rspline 0, 1, 0.5, 2.1
  kNear = (kUp > 0.45 ? 1 : 0.16)
  kNear portk kNear, 0.012
  kRasp oscili 0.5, 120
  kGate = (kRasp > -0.05 ? 1 : 0.25)
  kDense = 60+1500*kNear*kGate
  iSeed random 0.02, 0.98
  iSeed2 random 0.02, 0.98
  aD dust2 1, kDense
  aE dust2 1, kDense*0.4
  aHigh butterhp aD, 1700
  aMid butterbp aE, 1300, 1400
  aN Hiss 1
  aAir butterhp aN, 3500
  aS = tanh((aHigh*1.5+aMid*2.6+aAir*kNear*kGate*0.12)*(0.3+kNear)*2)*0.6
  aL = aS*(0.35+0.65*kTo)
  aR = aS*(1-0.65*kTo)
  outs aL, aR
  Send aL, aR, 0.2
endin
instr zap ; one spark that jumps
  aN Hiss 1
  iSeed random 0.02, 0.98
  kSnap randh 1, 140, iSeed
  aSnap interp abs(kSnap)^3
  kA expseg 1, 0.03, 0.4, p3-0.03, 0.001
  aB vco2 0.5, 121, 10
  aS butterhp (aN*(0.3+aSnap)+aB*0.4)*kA, 700
  aS = tanh(aS*2.4)*0.6
  outs aS, aS
  Send aS, aS, 0.3
endin
instr glass_cracks ; hot glass gets a crack: a hard snap, and small ones that run on from it
  iF[] fillarray 4300, 6650, 9100
  iT[] fillarray 0.07, 0.05, 0.03
  iA[] fillarray 0.16, 0.12, 0.1
  aA Ring iF, iT, iA
  aB Burst 0.02, 900, 14000, 1.5
  aC Burst 0.05, 3000, 14000, 0.5
  aHit = aA+aB+aC
  a1 delay aHit*0.6, 0.07
  a2 delay aHit*0.42, 0.11
  a3 delay aHit*0.5, 0.2
  a4 delay aHit*0.28, 0.235
  a5 delay aHit*0.2, 0.31
  aS = (aHit+a1+a2+a3+a4+a5)*0.25
  outs aS, aS
  Send aS, aS, 0.1
endin
instr train ; an engine of 1879 comes up the line and slows down
  kRate linseg 5.2, p3*0.75, 2.5, p3*0.25, 1.7
  kP phasor kRate
  kB = floor(phasor:k(kRate/4)*4)
  aP Pink
  aN Hiss 1
  kA = (kP < 0.22 ? kP/0.22 : (1-(kP-0.22)/0.78)^1.4)
  kA = kA*(kB == 0 ? 1 : 0.78)
  kA portk kA, 0.012
  aMid butterbp aP, 700, 900
  aHigh butterbp aN, 2300, 2600
  kNear linseg 0.15, p3*0.7, 1, p3*0.3, 0.75
  aPuff = (aMid*2.4+aHigh*0.34)*interp(kA*kNear)
  aSteam butterhp aN, 3800
  aRoll butterlp aP, 190
  aS = aPuff+aSteam*0.05*kNear+aRoll*1.1*kNear
  kW linseg 0, p3*0.13, 0, 0.1, 1, 0.9, 0.95, 0.25, 0, 0.25, 0, 0.1, 1, 1.3, 0.9, 0.4, 0, 1, 0
  kV lfo 0.006, 5.5
  aW1 oscili 0.1, 622*(1+kV)
  aW2 oscili 0.09, 740*(1+kV)
  aW3 oscili 0.08, 932*(1+kV)
  aW4 oscili 0.04, 1244*(1+kV)
  aBreath butterbp aN, 1500, 1500
  aW = (aW1+aW2+aW3+aW4+aBreath*0.12)*kW
  outs aS+aW, aS*0.9+aW*0.75
  Send aS*0.6+aW*1.4, aS*0.6+aW*1.4, 0.3
endin
instr dynamo ; iron that turns, and the brushes on it
  a1 vco2 0.3, 97, 0
  a2 vco2 0.22, 145.6, 0
  aHum butterlp a1+a2, 420
  aP Pink
  kT lfo 0.18, 6.1
  aWind butterbp aP, 520, 500
  aBrush butterhp aP, 4200
  kF rspline 0.85, 1.1, 0.3, 1.1
  aS = (aHum*0.8+aWind*(0.8+kT)*1.4+aBrush*0.22)*kF*0.5
  aR delay aS, 0.011
  outs aS, aR
endin
instr dynamo_up ; and how it begins to turn
  kF expseg 14, p3*0.8, 97, p3*0.2, 97
  kA linseg 0, 0.1, 0.4, p3*0.7, 1, p3*0.2-0.1, 0.85
  a1 vco2 0.3, kF, 0
  a2 vco2 0.22, kF*1.5, 0
  aP Pink
  aHum butterlp a1+a2, 180+kF*4
  aWind butterbp aP, 140+kF*4, 420
  kT oscili 0.4, kF/12
  aS = (aHum+aWind*(1+kT)*1.7)*kA*0.6
  outs aS, aS
  Send aS, aS, 0.12
endin
instr waterfall ; a wide one, near: a roar, and in it all the drops that are thrown off
  aP Pink
  aQ Pink
  aN Hiss 0.5
  aD dust2 1, 900
  aE dust2 1, 900
  kA rspline 0.8, 1.15, 1.2, 4.5
  kB rspline 0.8, 1.15, 1.1, 4.1
  aLow butterlp aP, 260
  aL butterbp aP, 900, 1500
  aR butterbp aQ, 900, 1500
  aTop butterbp aN, 3600, 4200
  aDl butterbp aD, 2200, 1800
  aDr butterbp aE, 2500, 1800
  outs (aLow*1.1+aL*kA*1.3+aTop*kB*0.3+aDl*1.7)*0.5, (aLow*1.1+aR*kB*1.3+aTop*kA*0.3+aDr*1.7)*0.5
endin
instr breaker ; a heavy switch goes in, and what waits behind it comes through
  iF[] fillarray 310, 742, 1390, 2480, 3900
  iT[] fillarray 0.45, 0.4, 0.3, 0.2, 0.12
  iA[] fillarray 0.5, 0.4, 0.3, 0.2, 0.14
  aA Ring iF, iT, iA
  aB Burst 0.06, 120, 5200, 0.9
  aLowB Burst 0.22, 40, 260, 1.2
  a1 delay aA*0.5+aB*0.5, 0.055
  aHum vco2 0.4, 60, 0
  aHum2 vco2 0.2, 120, 0
  aH butterlp aHum+aHum2, 480
  kH linseg 0, 0.12, 0, 0.35, 1, p3-1.47, 0.8, 1, 0
  aZ Hiss 1
  kZ expseg 0.001, 0.05, 0.7, 0.22, 0.001, 1, 0.0001
  aZ butterhp aZ*kZ, 2200
  aS = (aA*0.7+aB+aLowB+a1+aH*kH*0.42+aZ*0.4)*0.25
  outs aS, aS
  Send aS, aS, 0.28
endin
instr tram ; an electric car comes by: its motor climbs, its wheels roll, and it rings twice
  kUp linseg 0, p3*0.5, 1, p3*0.5, 0.75
  kNear linseg 0.2, p3*0.55, 1, p3*0.45, 0.25
  a1 vco2 0.2, 90+210*kUp, 0
  a2 vco2 0.12, 181+423*kUp, 0
  aM butterlp a1+a2, 1500
  aP Pink
  aRoll butterbp aP, 170, 240
  kJ lfo 0.35, 2.3
  aS = (aM*0.4+aRoll*(2+kJ))*kNear*0.8
  iF[] fillarray 1180, 2370, 3560, 5010
  iT[] fillarray 1.4, 0.9, 0.5, 0.3
  iA[] fillarray 0.4, 0.24, 0.14, 0.08
  aG Ring iF, iT, iA
  aG1 delay aG, 0.9
  aG2 delay aG, 1.22
  aS = (aS+(aG1+aG2)*0.55)*0.4
  outs aS, aS*0.85
  Send aS, aS, 0.16
endin
instr glow ; something begins to shine: air that opens, and a clear tone in it
  kA expseg 0.001, 0.5, 1, p3-0.5, 0.001
  aN Hiss 0.3
  aAir butterbp aN, 3200, 1800
  a1 oscili 0.22, 1174.7
  a2 oscili 0.16, 1762
  a3 oscili 0.1, 2349.3
  kV lfo 0.12, 5.2
  aS = (a1+a2+a3)*(1+kV)*kA+aAir*kA*0.35
  outs aS, aS
  Send aS, aS, 0.5
endin
instr sign_falls ; boards that come off a wall, and hit the stones
  aN Hiss 1
  kCr randh 1, 38, 0.37
  aSnap butterbp aN*interp(abs(kCr)^4), 900, 900
  kS linseg 0, 0.03, 1, 0.42, 0.5, 0.06, 0, 1, 0
  iF[] fillarray 143, 262, 417, 731, 1190
  iT[] fillarray 0.12, 0.1, 0.08, 0.05, 0.03
  iA[] fillarray 0.5, 0.45, 0.4, 0.3, 0.2
  aA Ring iF, iT, iA
  aB Burst 0.16, 90, 5200, 1.5
  aC Burst 0.05, 700, 9000, 0.9
  aHit = aA+aB+aC
  a1 delay aHit, 1.15
  a2 delay aHit*0.55, 1.33
  a3 delay aHit*0.42, 1.46
  a4 delay aHit*0.24, 1.55
  a5 delay aHit*0.14, 1.61
  aS = (aSnap*kS*1.2+a1+a2+a3+a4+a5)*0.25
  outs aS, aS
  Send aS, aS, 0.18
endin
instr same_way ; a current that always goes the same way
  kA linseg 0, 0.3, 1, p3-0.9, 1, 0.6, 0
  a1 oscili 0.2, 220
  a2 oscili 0.1, 330
  a3 oscili 0.05, 660
  aS = (a1+a2+a3)*kA
  outs aS, aS
  Send aS, aS, 0.2
endin
instr to_and_fro ; and one that goes to and fro
  kA linseg 0, 0.3, 1, p3-0.9, 1, 0.6, 0
  kT oscili 1, 1.25
  a1 oscili 0.2, 220*(1+0.03*kT)
  a2 oscili 0.1, 330*(1+0.03*kT)
  a3 oscili 0.06, 660*(1+0.03*kT)
  aS = (a1+a2+a3)*kA*(0.55+0.45*abs(kT))
  outs aS*(0.5+0.45*kT), aS*(0.5-0.45*kT)
  Send aS, aS, 0.2
endin
; Hands of six sizes: each of them claps when chance has it.
opcode Hands, aa, o
  iN xin
  iF[] fillarray 780, 1050, 1320, 1700, 2150, 2700
  aL = 0
  aR = 0
  if iN < 5 then
    aL, aR Hands iN+1
  endif
  aD dust2 1, 80+20*iN
  aH butterbp aD*30, iF[iN], iF[iN]*0.8
  aI butterbp aD*15, iF[iN]*1.9, iF[iN]
  iP = (iN % 2 == 0 ? 0.8 : 0.35)
  xout aL+(aH+aI)*iP, aR+(aH+aI)*(1.15-iP)
endop
instr clapping ; a hall full of them
  kA linseg 0, 0.5, 0.05, p3*0.45, 0.045, p3*0.55-0.5, 0
  aL, aR Hands
  aL = tanh(aL*0.35)*kA*8
  aR = tanh(aR*0.35)*kA*8
  outs aL, aR
  Send aL, aR, 0.35
endin
instr horn_of_ship ; a liner, some way off
  kA linseg 0, 0.18, 1, p3-1.1, 0.95, 0.9, 0
  kF linseg 0.96, 0.25, 1, p3-1.3, 1, 1, 0.97
  a1 vco2 0.3, 87*kF, 0
  a2 vco2 0.24, 109.8*kF, 0
  a3 vco2 0.16, 130.5*kF, 0
  aP Pink
  aS butterlp (a1+a2+a3)*kA, 900
  aS = tanh(aS*1.8)*0.6+butterbp(aP, 300, 260)*kA*0.25
  outs aS, aS
  Send aS, aS, 0.5
endin
`;
/** By what is written here: how long, how loud (all along, or at its peak), and what chance makes of it. */
type Loud = { all: number } | { peak: number };
const own: [string, string, number, Loud, number][] = [
	["coil", "coil", 24, { all: -31 }, 3],
	["zap", "zap", 0.7, { peak: -14 }, 1],
	["crack", "glass_cracks", 1.1, { peak: -9 }, 1],
	["train", "train", 9, { peak: -13 }, 1],
	["dynamo", "dynamo", 24, { all: -38 }, 1],
	["starts", "dynamo_up", 3.4, { peak: -14 }, 1],
	["falls", "waterfall", 24, { all: -34 }, 1],
	["breaker", "breaker", 4.6, { peak: -6 }, 1],
	["tram", "tram", 6.5, { peak: -14 }, 1],
	["glow", "glow", 3, { peak: -19 }, 1],
	["sign", "sign_falls", 3, { peak: -8 }, 1],
	["direct", "same_way", 5, { peak: -25 }, 1],
	["alternating", "to_and_fro", 6, { peak: -23 }, 1],
	["horn", "horn_of_ship", 3.6, { peak: -17 }, 1],
	["applause", "clapping", 5, { peak: -17 }, 1],
];
const made: [string, string, number, Loud, number][] = [
	["fire", "hearth", 24, { all: -40 }, 1],
	["harbour", "lapping", 24, { all: -40 }, 1],
	["shore", "sea-waves", 24, { all: -38 }, 2],
	["rain", "rain", 24, { all: -38 }, 1],
	["thunder", "thunder", 5, { peak: -9 }, 1],
	["whoosh", "whoosh", 1.6, { peak: -20 }, 1],
	["down", "clay-set", 0.6, { peak: -15 }, 1],
	["knock", "wooden-steps", 0.9, { peak: -15 }, 1],
	["tick", "rod-falls", 0.5, { peak: -15 }, 1],
	["snow", "snow-falls", 3.6, { peak: -24 }, 1],
	["boom", "dark-boom", 5, { peak: -9 }, 1],
];
/** From the recordings of the tales: whose, which, seconds of it (none: it goes on), and how loud. */
const kept: [string, string, number, number][] = [
	["evening", "tesla-at-sunset/evening-1", 0, -44],
	["night", "tesla-at-sunset/night-1", 0, -44],
	["people", "show-me-it-moves/crowd-1", 0, -36],
	["stone", "tesla-at-sunset/step-stone-1", 0.4, -31],
	["wood", "tesla-at-sunset/step-wood-1", 0.4, -31],
	["dig", "thor-the-bride/dig-1", 1, -26],
	["pen", "faraday/pen-1", 1.6, -31],
	["paper", "faraday/papers-1", 1.2, -30],
	["book", "circle-and-cross/book-1", 0.6, -26],
];
const [base, asked] = [
	await Bun.file(join(root, "orc/base.orc")).text(),
	(name: string) => !wanted.length || wanted.includes(name),
];
/** Has it played, and makes a file of it that is as long and as loud as it is to be. */
async function written(
	name: string,
	seconds: number,
	loud: Loud,
	play: (wav: string) => Promise<unknown>,
) {
	const wav = join(out, `fx-${name}.wav`);
	try {
		await play(wav);
		const it = await finished(wav, join(folder, `${name}.mp3`), {
			seconds,
			loud,
			ends: "all" in loud ? 0.02 : seconds / 4,
		});
		console.log(name, it.seconds.toFixed(1), it.loud, it.peak);
	} finally {
		await rm(wav, { force: true });
	}
}
await Promise.all([
	...own
		.filter(([name]) => asked(name))
		.map(([name, instrument, seconds, loud, take]) =>
			written(name, seconds, loud, async (wav) => {
				const csd = join(out, `fx-${name}.csd`);
				await Bun.write(
					csd,
					`<CsoundSynthesizer>\n<CsOptions>\n-d -m0 -W -f --omacro:SEED=${take * 11}\n</CsOptions>\n<CsInstruments>\n${base}\n${orc}\n</CsInstruments>\n<CsScore>\ni "Room" 0 ${seconds + 2}\ni "${instrument}" 0 ${seconds}\n</CsScore>\n</CsoundSynthesizer>\n`,
				);
				try {
					const { told } = await run([csound, "-o", wav, csd]);
					const wrong = String(told)
						.split("\n")
						.filter(
							(it) =>
								/error|not found|invalid/i.test(it) &&
								!/^\s*0 errors|errors in performance/.test(it),
						);
					if (wrong.length) throw new Error(wrong.slice(0, 5).join("\n"));
				} finally {
					await rm(csd, { force: true });
				}
			}),
		),
	...made
		.filter(([name]) => asked(name))
		.map(([name, of, seconds, loud, take]) =>
			written(name, seconds, loud, (wav) => effect(of, seconds, take, wav)),
		),
	...kept
		.filter(([name]) => asked(name))
		.map(async ([name, path, seconds, loud]) => {
			const it = await cut(
				join(import.meta.dir, "../../play/tales", `${path}.mp3`),
				seconds ? once(name, path, seconds, loud) : around(name, path, loud),
				join(folder, `${name}.mp3`),
			);
			console.log(name, it.seconds);
		}),
]);
