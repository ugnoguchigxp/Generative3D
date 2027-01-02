/**
 * Cel-shading material & size-adaptive outline helpers for quadrupeds.
 * Outline thickness scales with shoulderHeight^0.7 so chihuahua and lion read equally cleanly.
 */
import * as THREE from "three";

import type { Piece } from "./piece";

export function pieceTexture(
	piece: Piece,
	coat: THREE.Texture,
	disposables: Array<{ dispose: () => void }>,
) {
	if (piece.coatUV) return coat;
	const c = document.createElement("canvas");
	c.width = piece.art.width;
	c.height = piece.art.height;
	piece.art.draw(c.getContext("2d")!);
	const texture = new THREE.CanvasTexture(c);
	texture.colorSpace = THREE.SRGBColorSpace;
	disposables.push(texture);
	return texture;
}

export const ANIMAL_OUTLINE_COLOUR = "#3b322c";

export function outlineWidthFor(
	shoulderHeight: number,
	portrait = false,
): number {
	return (
		(portrait ? 0.00012 : 0.0045) *
		Math.pow(Math.max(0.12, shoulderHeight), 0.7)
	);
}

export function createToonGradient(portrait = false): THREE.DataTexture {
	// Keep the separation between light and shadow, but grade the light
	// across the small planes of a cat's cheeks and the bridge of the nose.
	const data = new Uint8Array(
		portrait
			? [
					76, 74, 77, 255, 93, 91, 95, 255, 115, 112, 114, 255, 135, 132, 130,
					255, 181, 177, 170, 255, 211, 207, 199, 255, 235, 231, 223, 255, 251,
					249, 243, 255,
				]
			: [
					142,
					138,
					134,
					255, // shadow step (slightly warm-neutral)
					246,
					244,
					240,
					255, // lit step
				],
	);
	const tex = new THREE.DataTexture(data, data.length / 4, 1);
	tex.minFilter = tex.magFilter = portrait
		? THREE.LinearFilter
		: THREE.NearestFilter;
	tex.needsUpdate = true;
	return tex;
}

/** Builds an extruded inside-out outline shell geometry matching `at` and `normal`. */
export function buildOutlineGeometry(
	at: Float32Array,
	normal: Float32Array,
	index: Uint32Array,
	width: number,
): THREE.BufferGeometry {
	const outAt = new Float32Array(at.length);
	for (let i = 0; i < at.length; i++) {
		outAt[i] = at[i]! + normal[i]! * width;
	}
	const geo = new THREE.BufferGeometry();
	geo.setAttribute("position", new THREE.BufferAttribute(outAt, 3));
	geo.setIndex(new THREE.BufferAttribute(index.slice(), 1));
	return geo;
}
