import { useNavigate } from "@tanstack/react-router";
import { lessonRequest } from "@shared/lessons";

declare module "@tanstack/history" {
	interface HistoryState {
		lesson?: { question: string; work?: string };
	}
}

export function useLesson() {
	const navigate = useNavigate();
	return (question: string, work?: string) => {
		if (!lessonRequest(question)) return false;
		void navigate({
			to: "/generative3d/lessons",
			state: { lesson: { question, work } },
		});
		return true;
	};
}
