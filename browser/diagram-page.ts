import { drawDiagram } from "../src/parts/diagram";
declare global {
	interface Window {
		drawDiagram: typeof drawDiagram;
	}
}
window.drawDiagram = drawDiagram;
