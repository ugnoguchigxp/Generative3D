import load from "@mujoco/mujoco";
import { Matrix4, Quaternion } from "three";
import { z } from "zod";

const command = z.strictObject({
	at: z.number().min(0).max(30),
	speed: z.number().min(-35).max(35),
	steer: z.number().min(-0.55).max(0.55),
	pan: z.number().min(-Math.PI).max(Math.PI),
});
const trial = z
	.strictObject({
		friction: z.number().min(0.05).max(2),
		commands: z.array(command).min(2).max(200),
	})
	.refine(
		({ commands }) =>
			commands[0]!.at === 0 &&
			commands.every(
				(c, i) =>
					c.at === Math.round(c.at * 1000) / 1000 &&
					(!i || c.at > commands[i - 1]!.at),
			),
		"指令は0秒から始め、1ミリ秒単位で時刻を増やしてください。",
	);

export function example(steer = 0.25, friction = 0.8) {
	return {
		friction,
		commands: [
			{ at: 0, speed: 0, steer: 0, pan: 0 },
			{ at: 0.1, speed: 0, steer: 0, pan: 0 },
			{ at: 0.35, speed: 15, steer: 0, pan: 0 },
			{ at: 0.6, speed: 15, steer: 0, pan: 0 },
			{ at: 0.8, speed: 15, steer, pan: 0 },
			{ at: 1.2, speed: 15, steer, pan: 0 },
			{ at: 1.4, speed: 15, steer, pan: 0.8 },
			{ at: 3, speed: 15, steer, pan: 0.8 },
		],
	};
}

const wheels = ["frontLeft", "frontRight", "rearLeft", "rearRight"];
export const bodies = ["chassis", ...wheels, "pan"];
export const wheelbase = 0.16,
	halfTrack = 0.07;
export const radius = 0.035;
const step = 0.001;

// MuJoCo axes: X forward, Y left, Z up. Each wheel spins about its own Y axis.
function model(friction: number) {
	const axles = wheels
		.map(
			(name, i) => `
		<body name="${name}" pos="${i < 2 ? wheelbase / 2 : -wheelbase / 2} ${i % 2 === 0 ? halfTrack : -halfTrack} 0">
			${i < 2 ? `<joint name="s${i}" axis="0 0 1" armature=".0001"/>` : ""}
			<joint name="r${i}" axis="0 1 0" armature=".00005"/>
			<geom type="cylinder" size="${radius} .010" quat=".70710678 .70710678 0 0" mass=".04"/>
		</body>`,
		)
		.join("");
	return `<mujoco>
	<compiler angle="radian"/>
	<option timestep="${step}" gravity="0 0 -9.81" integrator="implicitfast" cone="elliptic" impratio="10"/>
	<default><geom friction="${friction} .0001 .00001" solref=".006 1" condim="3"/></default>
	<worldbody>
		<geom type="plane" size="4 4 .1"/>
		<body name="chassis" pos="0 0 ${radius + 0.0001}">
			<freejoint/>
			<geom type="box" size=".10 .052 .015" mass=".68"/>
			${axles}
			<body name="pan" pos="0 0 .05">
				<joint name="pan" axis="0 0 1"/>
				<geom type="box" size=".025 .025 .015" mass=".16"/>
				<camera name="onboard" pos=".026 0 0" xyaxes="0 -1 0 0 0 1" fovy="60"/>
			</body>
		</body>
	</worldbody>
	<actuator>
		<velocity joint="r2" kv=".004" forcerange="-.06 .06"/>
		<velocity joint="r3" kv=".004" forcerange="-.06 .06"/>
		<position joint="s0" kp="1.8" kv=".025"/>
		<position joint="s1" kp="1.8" kv=".025"/>
		<position joint="pan" kp=".35" kv=".008"/>
	</actuator>
</mujoco>`;
}

type Command = z.infer<typeof command>;
function control(u: Float64Array, a: Command, b: Command, t: number) {
	const f = (t - a.at) / (b.at - a.at);
	const steer = a.steer + f * (b.steer - a.steer);
	const s = Math.sin(steer),
		c = Math.cos(steer);
	u[0] = u[1] = a.speed + f * (b.speed - a.speed);
	// Ackermann steering: the front wheels share an instantaneous turn centre.
	u[2] = Math.atan2(wheelbase * s, wheelbase * c - halfTrack * s);
	u[3] = Math.atan2(wheelbase * s, wheelbase * c + halfTrack * s);
	u[4] = a.pan + f * (b.pan - a.pan);
}

let module: ReturnType<typeof load> | undefined;
export async function drive(input: unknown) {
	const config = trial.parse(input);
	const mj = await (module ??= load());
	const xml = model(config.friction);
	const m = mj.MjModel.from_xml_string(xml);
	try {
		const d = new mj.MjData(m);
		try {
			const { commands } = config;
			const last = Math.round(commands.at(-1)!.at * 1000);
			const frames = [];
			let index = 1;
			for (let tick = 0; tick <= last; tick++) {
				const t = tick / 1000;
				if (tick % 20 === 0 || tick === last) {
					// Read the end of this tick, not the transforms from before the last mj_step.
					mj.mj_kinematics(m, d);
					mj.mj_camlight(m, d);
					const p: Float64Array = d.xpos,
						q: Float64Array = d.xquat;
					const poses = bodies.map((_, i) => {
						const k = 3 * (i + 1),
							j = 4 * (i + 1);
						// Z-up to Y-up. Rotate both the body basis and the world basis.
						return [
							p[k]!,
							p[k + 2]!,
							-p[k + 1]!,
							q[j + 1]!,
							q[j + 3]!,
							-q[j + 2]!,
							q[j]!,
						];
					});
					// Cameras in both formats already look down local -Z. Rotate only the world.
					const r = d.cam_xmat,
						eye = d.cam_xpos;
					const camera = new Quaternion().setFromRotationMatrix(
						new Matrix4().set(
							r[0],
							r[1],
							r[2],
							0,
							r[6],
							r[7],
							r[8],
							0,
							-r[3],
							-r[4],
							-r[5],
							0,
							0,
							0,
							0,
							1,
						),
					);
					poses.push([eye[0], eye[2], -eye[1], ...camera.toArray()]);
					if (
						Math.abs(d.time - t) > 1e-7 ||
						poses.some((row) => !row.every(Number.isFinite))
					) {
						throw Error(
							"走行計算が不安定になりました。指令を見直してください。",
						);
					}
					frames.push({
						t,
						poses,
						angles: [
							d.qpos[7] as number,
							d.qpos[9] as number,
							d.qpos[13] as number,
						],
					});
				}
				if (tick === last) break;
				if (t >= commands[index]!.at) index++;
				control(d.ctrl, commands[index - 1]!, commands[index]!, t);
				mj.mj_step(m, d);
			}
			return {
				engine: "MuJoCo",
				version: mj.mj_versionString(),
				step,
				config,
				xml,
				frames,
			};
		} finally {
			d.delete();
		}
	} finally {
		m.delete();
	}
}
export type Run = Awaited<ReturnType<typeof drive>>;
