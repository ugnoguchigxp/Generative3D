/** What the parts of works/ai-history give to its scripts and its tests, as far as those take it. */

export type Take = {
	who:
		| "語り"
		| "読み手・論文"
		| "読み手・問題"
		| "読み手・返事"
		| "読み手・ヒントンの回想"
		| "読み手・イリヤの回想";
	text: string;
	id: string;
	at: number;
	to: number;
};
export type Reading = {
	who:
		| "語り"
		| "読み手・論文"
		| "読み手・問題"
		| "読み手・返事"
		| "読み手・ヒントンの回想"
		| "読み手・イリヤの回想";
	text: string;
	id: string;
};
export type Edit = {
	duration: number;
	cueAt: (t: number) => { scene: number; line: Take | undefined };
	scenes: { from: number; to: number; voices: Take[] }[];
	timing: (
		takes: Readonly<Record<string, number>>,
	) => { from: number; to: number; voices: Take[] }[];
};
export type Script = {
	fps: number;
	chapters: readonly { lines: readonly Reading[] }[];
};
export type Episode = {
	episode: {
		revealOnCue: boolean;
		scenes: {
			name: string;
			to: number;
			lines: { text: string; from: number; to: number }[];
		}[];
	};
};
