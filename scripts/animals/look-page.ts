/**
 * Browser-side renderer for Stage 2-5 inspection sheets, GLB export, and GLTFLoader readback verification.
 */
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import { legs, walkDuty } from "../../src/animals/support";
import { shadeCat, shadeTips } from "../../src/animals/cat-surface";
import * as THREE from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { makeAnimal, type MadeAnimal } from "../../src/animals/animal";
import { type AskedAnimal, settled } from "../../src/animals/asked";
import type { MotionKind } from "../../src/animals/dials";
import { exportAnimalGlb } from "./file";
import { type AnimalBank, readAnimalBank } from "../../src/animals/model";
import { catGesture, type CatGesture } from "../../src/animals/cat-motion";
import { eyelids } from "../../src/animals/face";
import { smallMotion } from "../../src/animals/small-motion";
import { buildMotion, type MotionFrame } from "../../src/animals/motion";
import { paintAnimalTexture } from "../../src/animals/paint";
import { settleSkin } from "../../src/animals/skin";
import { facing } from "../../src/animals/piece";
import { applyAffineLBS, rotateBoneChain } from "../../src/animals/rig";
import {
	ANIMAL_OUTLINE_COLOUR,
	pieceTexture,
	buildOutlineGeometry,
	createToonGradient,
	outlineWidthFor,
} from "../../src/animals/toon";

export interface LookCell {
	asked: AskedAnimal;
	label: string;
	yawDeg: number;
	pitchDeg?: number;
	view: "full" | "head";
	motion?: MotionKind | "hop" | "rear";
	gesture?: CatGesture;
	second?: number;
	/** When true, render with an orthographic camera tightly framed to the animal. */
	ortho?: boolean;
	/** Inspect the unpainted surface without outlines or fur. */
	clay?: boolean;
	/** When true (with ortho), render top-down with nose (+Z) pointing right. */
	topView?: boolean;
}

export interface LookSheet {
	columns: number;
	width: number;
	height: number;
	cells: LookCell[];
	/** When true, draw multiple animals side by side on the same ground plane in world scale. */
	sharedScale?: boolean;
	sharedCells?: Array<{ asked: AskedAnimal; x: number; label: string }>;
}

let cachedBank: AnimalBank | null = null;
async function getBank(): Promise<AnimalBank> {
	if (!cachedBank) {
		const res = await fetch("/animals.bin");
		cachedBank = readAnimalBank(new Uint8Array(await res.arrayBuffer()));
	}
	return cachedBank;
}

function bytesToBase64(bytes: Uint8Array): string {
	let bin = "";
	const chunk = 0x8000;
	for (let i = 0; i < bytes.length; i += chunk) {
		bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
	}
	return btoa(bin);
}

function buildRenderedGroup(
	bank: AnimalBank,
	animal: MadeAnimal,
	gradient: THREE.DataTexture,
	disposables: Array<{ dispose: () => void }>,
	motion?: MotionKind | "hop" | "rear",
	second = 0,
	textureSize = 512,
	gesture?: CatGesture,
	clay = false,
): THREE.Group {
	const family = bank.families[animal.family];
	const shades = animal.portrait ? createToonGradient(true) : gradient;
	if (shades !== gradient) disposables.push(shades);
	let at = animal.at;
	let uv = animal.uv;
	let normal = animal.normal;
	let posedPieces = animal.pieces;
	const allIdx = new Uint32Array(animal.skin.length + animal.eye.length);
	allIdx.set(animal.skin, 0);
	allIdx.set(animal.eye, animal.skin.length);

	if (motion || gesture) {
		const pose: MotionFrame = motion
			? motion === "hop" || motion === "rear"
				? smallMotion(animal, motion).at(second)
				: buildMotion(
						motion,
						animal.rest,
						animal.family,
						animal.shoulderHeight,
					).at(second)
			: { rotations: {}, rootOffsetY: 0 };
		const st = gesture ? catGesture(pose, gesture, second) : pose;
		const eyes = gesture ? eyelids(animal) : undefined;
		if (eyes) {
			eyes.close(0, undefined, st.expression, st.cat);
			uv = eyes.uv;
		}
		const fk = rotateBoneChain(animal.rest, st.rotations);
		at = applyAffineLBS(
			eyes?.at ?? animal.at,
			animal.of,
			animal.hold,
			fk.matrices,
		);
		if (motion === "sit") settleSkin(family, animal, at, st.rootOffsetY);
		for (let v = 0; v < at.length / 3; v++) at[v * 3 + 1]! += st.rootOffsetY;
		posedPieces = animal.pieces.map((p) => {
			const pat = applyAffineLBS(
				eyes?.detail(p.at) ?? p.at,
				p.of,
				p.hold,
				fk.matrices,
			);
			for (let v = 0; v < pat.length / 3; v++)
				pat[v * 3 + 1]! += st.rootOffsetY;
			return { ...p, at: pat, normal: facing(pat, p.index) };
		});
		normal = facing(at, allIdx, family.same);
	}

	const group = new THREE.Group();
	const skinGeo = new THREE.BufferGeometry();
	skinGeo.setAttribute("position", new THREE.BufferAttribute(at, 3));
	skinGeo.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
	skinGeo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
	skinGeo.setIndex(new THREE.BufferAttribute(allIdx, 1));
	disposables.push(skinGeo);

	if (clay) {
		const material = new THREE.MeshStandardMaterial({
			color: 0xb5afa4,
			roughness: 0.92,
		});
		disposables.push(material);
		group.add(new THREE.Mesh(skinGeo, material));
	} else {
		const lenZ = Math.max(
			0.2,
			animal.rest.tail[8 * 3 + 2]! - animal.rest.head[1 * 3 + 2]!,
		);
		const rgba = paintAnimalTexture(
			family,
			animal.settled,
			lenZ / animal.shoulderHeight,
			textureSize,
			animal.portrait,
		);
		const tex = new THREE.DataTexture(
			rgba,
			textureSize,
			textureSize,
			THREE.RGBAFormat,
		);
		tex.minFilter = tex.magFilter = THREE.LinearFilter;
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.flipY = false;
		tex.needsUpdate = true;
		disposables.push(tex);

		const skinMat = new THREE.MeshToonMaterial({
			gradientMap: shades,
			map: tex,
		});
		shadeCat(animal, skinGeo, skinMat);
		disposables.push(skinMat);
		const skinMesh = new THREE.Mesh(skinGeo, skinMat);
		group.add(skinMesh);

		const lineW = outlineWidthFor(animal.shoulderHeight, !!animal.portrait);
		const outGeo = buildOutlineGeometry(at, normal, allIdx, lineW);
		const outMat = new THREE.MeshBasicMaterial({
			color: ANIMAL_OUTLINE_COLOUR,
			side: THREE.BackSide,
		});
		disposables.push(outGeo, outMat);
		group.add(new THREE.Mesh(outGeo, outMat));

		// Attached Pieces
		for (const p of posedPieces) {
			const pTex = pieceTexture(p, tex, disposables);

			const pGeo = new THREE.BufferGeometry();
			pGeo.setAttribute("position", new THREE.BufferAttribute(p.at, 3));
			pGeo.setAttribute("normal", new THREE.BufferAttribute(p.normal, 3));
			pGeo.setAttribute("uv", new THREE.BufferAttribute(p.uv, 2));
			pGeo.setIndex(new THREE.BufferAttribute(p.index, 1));
			disposables.push(pGeo);

			const pMat = new THREE.MeshToonMaterial({
				gradientMap: shades,
				map: pTex,
				side: p.thin ? THREE.DoubleSide : THREE.FrontSide,
			});
			shadeTips(p.name, pMat);
			disposables.push(pMat);
			group.add(new THREE.Mesh(pGeo, pMat));

			const pScale = p.thin ? 0 : (p.outlineScale ?? 0.78);
			if (pScale > 0) {
				const pOutGeo = buildOutlineGeometry(
					p.at,
					p.normal,
					p.index,
					lineW * pScale,
				);
				disposables.push(pOutGeo);
				group.add(new THREE.Mesh(pOutGeo, outMat));
			}
		}
	}
	// Ground ellipse shadow
	skinGeo.computeBoundingBox();
	const box = skinGeo.boundingBox!;
	const sz = box.getSize(new THREE.Vector3());
	const ctr = box.getCenter(new THREE.Vector3());
	const discGeo = new THREE.CircleGeometry(1, 28);
	discGeo.rotateX(-Math.PI / 2);
	const minRadius = Math.min(0.08, animal.shoulderHeight * 0.39);
	discGeo.scale(
		Math.max(minRadius, sz.x * 0.56),
		1,
		Math.max(minRadius, sz.z * 0.52),
	);
	const discMat = new THREE.MeshBasicMaterial({
		color: "#dedad3",
		depthWrite: false,
	});
	disposables.push(discGeo, discMat);
	const disc = new THREE.Mesh(discGeo, discMat);
	disc.position.set(ctr.x, -0.002, ctr.z);
	group.add(disc);

	return group;
}

export async function drawSheet(sheet: LookSheet): Promise<string> {
	const bank = await getBank();
	const gradient = createToonGradient();
	const { width, height, columns } = sheet;

	if (sheet.sharedScale && sheet.sharedCells) {
		const renderer = new THREE.WebGLRenderer({
			antialias: true,
			preserveDrawingBuffer: true,
		});
		renderer.setPixelRatio(2);
		renderer.setSize(width, height, false);
		renderer.setClearColor("#f6f5f2", 1);
		const scene = new THREE.Scene();
		scene.background = new THREE.Color("#f6f5f2");
		const key = new THREE.DirectionalLight("#fffbf2", 1.85);
		key.position.set(-2.5, 4.5, 3.5);
		scene.add(key);
		scene.add(new THREE.AmbientLight("#eceae4", 0.55));
		const disposables: Array<{ dispose: () => void }> = [];

		// Ground line grid
		const grid = new THREE.GridHelper(6, 12, "#c8c2b8", "#e2ded7");
		scene.add(grid);

		for (const item of sheet.sharedCells) {
			const s = settled(item.asked);
			const animal = makeAnimal(bank, s, { applyPose: true });
			const grp = buildRenderedGroup(bank, animal, gradient, disposables);
			grp.position.x = item.x;
			scene.add(grp);
		}
		const camera = new THREE.PerspectiveCamera(28, width / height, 0.05, 50);
		camera.position.set(1.2, 1.35, 6.2);
		camera.lookAt(0, 0.58, 0.15);
		renderer.render(scene, camera);

		const c = document.createElement("canvas");
		c.width = width;
		c.height = height;
		const ctx = c.getContext("2d")!;
		ctx.drawImage(renderer.domElement, 0, 0, width, height);
		ctx.font = "600 14px -apple-system, BlinkMacSystemFont, sans-serif";
		ctx.fillStyle = "#332c26";
		ctx.fillText(
			"同一縮尺比較：左から チワワ (0.18m) / 柴犬 (0.39m) / 狼 (0.72m) / ライオン (1.05m) / 鹿 (0.96m)",
			16,
			26,
		);
		for (const d of disposables) d.dispose();
		gradient.dispose();
		renderer.dispose();
		return c.toDataURL("image/webp", 0.9);
	}

	const rows = Math.ceil(sheet.cells.length / columns);
	const renderer = new THREE.WebGLRenderer({
		antialias: true,
		preserveDrawingBuffer: true,
	});
	renderer.setPixelRatio(2);
	renderer.setSize(width * columns, height * rows, false);
	renderer.setClearColor("#f6f5f2", 1);

	const outCanvas = document.createElement("canvas");
	outCanvas.width = width * columns;
	outCanvas.height = height * rows;
	const ctx = outCanvas.getContext("2d")!;
	ctx.fillStyle = "#f6f5f2";
	ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);

	const scene = new THREE.Scene();
	scene.background = new THREE.Color("#f6f5f2");
	const key = new THREE.DirectionalLight("#fffbf2", 1.85);
	key.position.set(-2, 4, 3);
	scene.add(key);
	scene.add(new THREE.AmbientLight("#eceae4", 0.55));
	const fill = new THREE.DirectionalLight("#f2f2ff", 0.94);
	fill.position.set(2, 2, -4);
	scene.add(fill);
	const camera = new THREE.PerspectiveCamera(30, width / height, 0.02, 50);

	renderer.setScissorTest(true);
	for (let i = 0; i < sheet.cells.length; i++) {
		const cell = sheet.cells[i]!;
		fill.visible = !!cell.clay;
		const s = settled(cell.asked);
		const animal = makeAnimal(bank, s, {
			applyPose: !cell.motion && !cell.gesture,
			includePieces: !cell.clay,
		});
		const disposables: Array<{ dispose: () => void }> = [];
		const grp = buildRenderedGroup(
			bank,
			animal,
			gradient,
			disposables,
			cell.motion,
			cell.second ?? 0,
			cell.view === "head" ? 1024 : 512,
			cell.gesture,
			cell.clay,
		);
		scene.add(grp);

		const box = new THREE.Box3().setFromObject(grp);
		const size = box.getSize(new THREE.Vector3());
		const center = box.getCenter(new THREE.Vector3());
		let target = center.clone();
		let radius = Math.max(size.x, size.y, size.z) * 0.6;
		if (cell.view === "head") {
			const hx = animal.rest.head[8 * 3]!;
			const hy = animal.rest.head[8 * 3 + 1]!;
			const hz = animal.rest.head[8 * 3 + 2]!;
			const tx = animal.rest.tail[8 * 3]!;
			const ty = animal.rest.tail[8 * 3 + 1]!;
			const tz = animal.rest.tail[8 * 3 + 2]!;
			target.set(
				(hx + tx) * 0.5,
				(hy + ty) * 0.5 + animal.shoulderHeight * 0.04,
				(hz + tz) * 0.5,
			);
			let crown = hy,
				span = 0;
			for (let v = 0; v < animal.at.length / 3; v++)
				if (animal.anat[5 * v + 3] === 2)
					crown = Math.max(crown, animal.at[v * 3 + 1]!);
			if (s.cat?.tufts || s.horns.kind !== "none")
				for (const piece of animal.pieces) {
					if (
						!(s.cat?.tufts && piece.coatUV) &&
						piece.name !== "antlers" &&
						!piece.name.endsWith("_horns")
					)
						continue;
					for (let i = 1; i < piece.at.length; i += 3) {
						crown = Math.max(crown, piece.at[i]!);
						if (!piece.coatUV)
							span = Math.max(
								span,
								Math.hypot(
									piece.at[i - 1]! - target.x,
									piece.at[i + 1]! - target.z,
								),
							);
					}
				}
			if (s.species === "rabbit")
				target.y +=
					0.349 * Math.max(0, crown - target.y - 0.366 * animal.shoulderHeight);
			if (s.horns.kind === "antler")
				target.y +=
					0.379 * Math.max(0, crown - target.y - 0.256 * animal.shoulderHeight);
			radius = Math.max(
				(crown - target.y) * 1.05,
				span,
				animal.shoulderHeight * 0.34,
				Math.hypot(tx - hx, ty - hy, tz - hz) *
					(s.species === "boar" ? 0.588 : 0.9),
			);
		}
		const dist = (radius / Math.sin((camera.fov * Math.PI) / 360)) * 1.15;
		const yaw = (cell.yawDeg * Math.PI) / 180;
		const pitch = ((cell.pitchDeg ?? 10) * Math.PI) / 180;
		let activeCam: THREE.Camera = camera;
		if (cell.ortho) {
			const aspect = width / height;
			// Use the same projected scale in profile, plan and front elevation.
			const head = cell.view === "head";
			const focus = head ? target : center;
			const span = head
				? radius * aspect * 1.105
				: Math.max(size.z, size.y * aspect, size.x * aspect) * 0.62;
			const orthoCam = new THREE.OrthographicCamera(
				-span,
				span,
				span / aspect,
				-span / aspect,
				0.02,
				50,
			);
			const d = Math.max(2, radius * 4);
			if (cell.topView) {
				orthoCam.up.set(1, 0, 0);
				orthoCam.position.set(focus.x, focus.y + d, focus.z);
			} else {
				orthoCam.up.set(0, 1, 0);
				orthoCam.position.set(
					focus.x + Math.sin(yaw) * Math.cos(pitch) * d,
					focus.y + Math.sin(pitch) * d,
					focus.z + Math.cos(yaw) * Math.cos(pitch) * d,
				);
			}
			orthoCam.lookAt(focus);
			orthoCam.updateMatrixWorld();
			activeCam = orthoCam;
		} else {
			camera.position.set(
				target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
				target.y + Math.sin(pitch) * dist,
				target.z + Math.cos(yaw) * Math.cos(pitch) * dist,
			);
			camera.far =
				cell.view === "head" && s.cat && Math.cos(yaw) > 0.94
					? dist + 1.4 * animal.shoulderHeight
					: 50;
			camera.updateProjectionMatrix();
			camera.lookAt(target);
			camera.updateMatrixWorld();
		}

		const colIdx = i % columns;
		const rowIdx = Math.floor(i / columns);
		const vx = colIdx * width;
		const vy = (rows - 1 - rowIdx) * height;
		renderer.setViewport(vx, vy, width, height);
		renderer.setScissor(vx, vy, width, height);
		renderer.render(scene, activeCam);

		scene.remove(grp);
		for (const d of disposables) d.dispose();
	}

	ctx.drawImage(renderer.domElement, 0, 0, outCanvas.width, outCanvas.height);
	ctx.font = "600 12px -apple-system, BlinkMacSystemFont, sans-serif";
	ctx.textBaseline = "bottom";
	for (let i = 0; i < sheet.cells.length; i++) {
		const colIdx = i % columns;
		const rowIdx = Math.floor(i / columns);
		const x = colIdx * width;
		const y = rowIdx * height;
		ctx.strokeStyle = "#dedad2";
		ctx.lineWidth = 1;
		ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
		if (!sheet.cells[i]!.label) continue;
		ctx.fillStyle = "rgba(246, 245, 242, 0.85)";
		ctx.fillRect(x + 5, y + height - 22, width - 10, 18);
		ctx.fillStyle = "#332c26";
		ctx.fillText(sheet.cells[i]!.label, x + 9, y + height - 8);
	}

	gradient.dispose();
	renderer.dispose();
	return outCanvas.toDataURL("image/webp", 0.9);
}

export async function exportFile(
	asked: AskedAnimal,
	plain = false,
): Promise<string> {
	const bank = await getBank();
	const s = settled(asked);
	const animal = makeAnimal(bank, s, { applyPose: false, includePieces: true });
	const bytes = await exportAnimalGlb(bank, animal, plain);
	return bytesToBase64(bytes);
}

/** Loads a GLB via plain GLTFLoader, measures mid-keyframe toe slip (% shoulderHeight), and checks clips. */
export async function verifyGlbRuntime(
	glbBase64: string,
	shoulderHeight: number,
): Promise<{
	clips: Array<{ name: string; duration: number; speed: number }>;
	walkSlipPct: number;
	walkHeightPct: number;
	contactCounts: number[];
	walkMinToeY: number;
	verts: number;
	tris: number;
}> {
	await MeshoptDecoder.ready;
	const raw = Uint8Array.from(atob(glbBase64), (c) => c.charCodeAt(0));
	const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
	const gltf = await loader.parseAsync(raw.buffer, "");
	let verts = 0;
	let tris = 0;
	gltf.scene.traverse((o) => {
		if (o instanceof THREE.Mesh) {
			const g = o.geometry as THREE.BufferGeometry;
			verts += g.getAttribute("position")?.count ?? 0;
			tris += (g.index?.count ?? g.getAttribute("position")?.count ?? 0) / 3;
		}
	});
	const clips = gltf.animations.map((c) => ({
		name: c.name,
		duration: c.duration,
		speed: Number((c.userData as { speed?: number })?.speed ?? 0),
	}));

	const walkClip = gltf.animations.find((c) => c.name === "walk");
	if (!walkClip || !(walkClip.duration > 0))
		throw new Error("Missing walk cycle");
	const speed = Number(walkClip.userData?.speed);
	if (!(speed > 0 && Number.isFinite(speed)))
		throw new Error("Missing walk speed");
	const mixer = new THREE.AnimationMixer(gltf.scene);
	mixer.clipAction(walkClip).play();
	let maxSlip = 0,
		walkMinToeY = Infinity,
		maxHeight = 0;
	const contactCounts: number[] = [];
	// Compare positions in world space over each entire stance interval, including
	// stances that span the animation seam. Never discard a toe that lifts or reverses.
	for (const { toe, phase } of legs) {
		const foot = gltf.scene.getObjectByName(toe);
		if (!foot) throw new Error("Missing contact marker " + toe);
		const tmp = new THREE.Vector3();
		const origin = new THREE.Vector3();
		let count = 0;
		for (let i = 0; i <= 128 * walkDuty; i++) {
			const elapsed = (walkClip.duration * i) / 128;
			mixer.setTime(((1 - phase + i / 128) % 1) * walkClip.duration);
			foot.getWorldPosition(tmp);
			tmp.z += speed * elapsed;
			if (!Number.isFinite(tmp.x + tmp.y + tmp.z))
				throw new Error("Invalid contact " + toe);
			if (!i) origin.copy(tmp);
			maxSlip = Math.max(
				maxSlip,
				Math.hypot(tmp.z - origin.z, tmp.x - origin.x),
			);
			maxHeight = Math.max(maxHeight, Math.abs(tmp.y));
			walkMinToeY = Math.min(walkMinToeY, tmp.y);
			count++;
		}
		if (count < 2) throw new Error("Unsampled contact " + toe);
		contactCounts.push(count);
	}
	mixer.stopAllAction();
	return {
		clips,
		walkSlipPct: (maxSlip * 100) / shoulderHeight,
		walkHeightPct: (maxHeight * 100) / shoulderHeight,
		walkMinToeY,
		contactCounts,
		verts,
		tris,
	};
}

/** Renders a four-column contact sheet from actual reloaded compressed GLBs. */
export async function renderGlbSheet(
	entries: Array<{ label: string; glbBase64: string; yawDeg?: number }>,
): Promise<string> {
	await MeshoptDecoder.ready;
	const columns = 4;
	const rows = Math.ceil(entries.length / columns);
	const width = 320;
	const height = 280;
	const renderer = new THREE.WebGLRenderer({
		antialias: true,
		preserveDrawingBuffer: true,
	});
	renderer.setPixelRatio(2);
	renderer.setSize(width * columns, height * rows, false);
	renderer.setClearColor("#f6f5f2", 1);

	const outCanvas = document.createElement("canvas");
	outCanvas.width = width * columns;
	outCanvas.height = height * rows;
	const ctx = outCanvas.getContext("2d")!;
	ctx.fillStyle = "#f6f5f2";
	ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);

	const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
	const camera = new THREE.PerspectiveCamera(30, width / height, 0.02, 50);
	renderer.setScissorTest(true);

	for (let i = 0; i < entries.length; i++) {
		const entry = entries[i]!;
		const raw = Uint8Array.from(atob(entry.glbBase64), (c) => c.charCodeAt(0));
		const gltf = await loader.parseAsync(raw.buffer, "");
		const scene = new THREE.Scene();
		scene.background = new THREE.Color("#f6f5f2");
		scene.add(gltf.scene);

		const box = new THREE.Box3().setFromObject(gltf.scene);
		const size = box.getSize(new THREE.Vector3());
		const center = box.getCenter(new THREE.Vector3());
		const radius = Math.max(size.x, size.y, size.z) * 0.58;
		const dist = (radius / Math.sin((camera.fov * Math.PI) / 360)) * 1.15;
		const yaw = ((entry.yawDeg ?? 55) * Math.PI) / 180;
		const pitch = (12 * Math.PI) / 180;
		camera.position.set(
			center.x + Math.sin(yaw) * Math.cos(pitch) * dist,
			center.y + Math.sin(pitch) * dist,
			center.z + Math.cos(yaw) * Math.cos(pitch) * dist,
		);
		camera.lookAt(center);
		camera.updateMatrixWorld();

		// Subtle ground ellipse beneath animal
		const discGeo = new THREE.CircleGeometry(1, 24);
		discGeo.rotateX(-Math.PI / 2);
		discGeo.scale(
			Math.max(0.08, size.x * 0.56),
			1,
			Math.max(0.08, size.z * 0.52),
		);
		const discMat = new THREE.MeshBasicMaterial({
			color: "#dedad3",
			depthWrite: false,
		});
		const disc = new THREE.Mesh(discGeo, discMat);
		disc.position.set(center.x, -0.002, center.z);
		scene.add(disc);

		const colIdx = i % columns;
		const rowIdx = Math.floor(i / columns);
		const vx = colIdx * width;
		const vy = (rows - 1 - rowIdx) * height;
		renderer.setViewport(vx, vy, width, height);
		renderer.setScissor(vx, vy, width, height);
		renderer.render(scene, camera);

		discGeo.dispose();
		discMat.dispose();
	}

	ctx.drawImage(renderer.domElement, 0, 0, outCanvas.width, outCanvas.height);
	ctx.font = "600 12px -apple-system, BlinkMacSystemFont, sans-serif";
	ctx.textBaseline = "bottom";
	for (let i = 0; i < entries.length; i++) {
		const colIdx = i % columns;
		const rowIdx = Math.floor(i / columns);
		const x = colIdx * width;
		const y = rowIdx * height;
		ctx.strokeStyle = "#dedad2";
		ctx.lineWidth = 1;
		ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
		ctx.fillStyle = "rgba(246, 245, 242, 0.88)";
		ctx.fillRect(x + 5, y + height - 22, width - 10, 18);
		ctx.fillStyle = "#332c26";
		ctx.fillText(entries[i]!.label, x + 9, y + height - 8);
	}
	renderer.dispose();
	return outCanvas.toDataURL("image/webp", 0.9);
}

/** Benchmarks 30 simultaneously animated quadrupeds at 1920x1080. */
export async function bench30Fps(glbBase64: string): Promise<number> {
	await MeshoptDecoder.ready;
	const raw = Uint8Array.from(atob(glbBase64), (c) => c.charCodeAt(0));
	const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
	const base = await loader.parseAsync(raw.buffer, "");
	const walk = base.animations.find((c) => c.name === "walk")!;

	const renderer = new THREE.WebGLRenderer({ antialias: false });
	renderer.setSize(1920, 1080, false);
	const scene = new THREE.Scene();
	scene.background = new THREE.Color("#f6f5f2");
	const camera = new THREE.PerspectiveCamera(40, 1920 / 1080, 0.1, 80);
	camera.position.set(0, 4, 11);
	camera.lookAt(0, 0.5, 0);

	const mixers: THREE.AnimationMixer[] = [];
	for (let i = 0; i < 30; i++) {
		const clone = cloneSkeleton(base.scene);
		clone.position.set(((i % 6) - 2.5) * 1.4, 0, (Math.floor(i / 6) - 2) * 2.0);
		scene.add(clone);
		const m = new THREE.AnimationMixer(clone);
		const a = m.clipAction(walk);
		a.time = (i / 30) * walk.duration;
		a.play();
		mixers.push(m);
	}
	// Warmup
	renderer.render(scene, camera);
	const gl = renderer.getContext();
	const pixel = new Uint8Array(4);
	const sync = () =>
		gl.readPixels(960, 540, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
	sync();
	const frames = 48;
	const t0 = performance.now();
	for (let f = 0; f < frames; f++) {
		for (const m of mixers) m.update(1 / 24);
		renderer.render(scene, camera);
		if (f % 4 === 3) sync();
	}
	const elapsed = (performance.now() - t0) / 1000;
	renderer.dispose();
	return frames / Math.max(0.001, elapsed);
}

Object.assign(window, {
	drawSheet,
	exportFile,
	verifyGlbRuntime,
	renderGlbSheet,
	bench30Fps,
});
