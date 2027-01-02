import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { type Build, free } from "./shapes";
import { fileFor } from "../files";
import { resources } from "./resources";
const use = resources(read);
export async function model(name: string, signal: AbortSignal) {
	const { scene: body } = await use(name, signal, (bytes) =>
		new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, ""),
	);
	if (signal.aborted) {
		free(body);
		signal.throwIfAborted();
	}
	return body;
}
async function read(name: string, signal: AbortSignal) {
	const data = document.getElementById(name)?.textContent;
	if (data) return Uint8Array.from(atob(data), (v) => v.charCodeAt(0)).buffer;
	if (location.protocol === "file:") throw new Error("単体版に未収録です。");
	const res = await fetch("./models/" + name + ".glb", { signal });
	if (!res.ok) throw new Error("模型を取得できませんでした。");
	return res.arrayBuffer();
}
export const build: Build = async (nodes, _, signal) => {
	const n = nodes.find((i) => i.key === "airliner" || i.key === "bridges")!;
	const name = fileFor(n);
	const body = await model(name, signal);
	body.traverse((o) => {
		if (/^(lit\d+|bead|extra|viaduct|puff-.+|shade|gear)$/.test(o.name))
			o.visible = false;
		if (o.name === "seventh" && n.values.scene === "six-lines")
			o.visible = false;
		if (o instanceof T.Mesh)
			for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
				m.metalness = 0;
				m.roughness = 0.65;
			}
	});
	const group = new T.Group();
	group.add(body);
	if (n.key === "bridges") body.rotation.x = -Math.PI / 2;
	const bounds = new T.Box3().setFromObject(group);
	const center = bounds.getCenter(new T.Vector3());
	body.position.sub(center);
	return { body: group, span: bounds.getSize(new T.Vector3()).length() * 0.85 };
};
