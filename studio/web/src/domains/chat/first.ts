/** What somebody asked for before there was a work. The page of the work that was made for it takes it, once. */
let first: { id: string; request: string } | undefined;

export function handOver(id: string, request: string) {
	first = { id, request };
}
export function takeOver(id: string) {
	const request = first?.id === id ? first.request : undefined;
	first = undefined;
	return request;
}
