import { Link, useLocation } from "@tanstack/react-router";
import { StudioHeader } from "../components/studio-header";

export function ExplainView() {
	const lesson = useLocation({ select: (location) => location.state.lesson });
	const handoff = lesson
		? `?${new URLSearchParams({ question: lesson.question })}`
		: "";
	return (
		<main className="studio-explain">
			<StudioHeader title="仕組みの実験">
				{lesson?.work ? (
					<Link to="/generative3d/$id" params={{ id: lesson.work }}>
						元の chat に戻る
					</Link>
				) : (
					<Link to="/generative3d">場面を頼む chat へ</Link>
				)}
			</StudioHeader>
			<iframe
				title="chat 単体版"
				src={`/assets/explain/index.html#ask${handoff}`}
			/>
		</main>
	);
}
