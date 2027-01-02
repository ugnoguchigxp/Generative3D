import { button, el } from "./controls";
import { icon } from "./icons";
import type { Template } from "../../src/explain/core/templates";

export const input = document.querySelector("textarea")!;
const send = button("send");
let answering = false;

function syncSend() {
	send.disabled = !answering && !input.value.trim();
}
// The standalone page can run the selected example. Typing always starts a free-form request.
export type Example = { template: Template; changes: object[] };
export let example: Example | undefined;
input.oninput = () => {
	example = undefined;
	syncSend();
};
export function setDraft(text: string, selection?: Example) {
	example = selection;
	input.value = text;
	syncSend();
}

button("sample").onclick = () => {
	setDraft(button("sample").querySelector("span")!.textContent, {
		template: "courtroom@1",
		changes: [{ target: "paper", invoke: { op: "present" } }],
	});
	input.focus();
	input.setSelectionRange(input.value.length, input.value.length);
};

export function showChat(view: "home" | "chat" | "preview", busy: boolean) {
	document.body.dataset.view = view;
	answering = busy;
	send.replaceChildren(icon(busy ? "stop" : "send"));
	send.ariaLabel = busy ? "回答を取り消す" : "送信";
	send.title = busy ? "回答を取り消す" : "送信（Enter）";
	syncSend();
}

export function speaker(ai: boolean, old = false) {
	const label = document.createElement("div");
	label.className = "speaker";
	label.append(icon("cube"), ai ? "Claude" : "Generative3D");
	if (old) label.append(" ・ 履歴");
	return label;
}

const picker = el("picker");
picker.addEventListener("click", (event) => {
	if (event.target instanceof Element && event.target.closest("button"))
		picker.hidePopover();
});
