/** What a card may name, with what each is called, for whoever writes one. */
import { beards, blends, brows } from "../../src/people/choices";
import { costumes } from "../../src/people/costumes";
import { hairKinds, hats } from "../../src/people/hair";
import { closet } from "../../src/people/understood";

type Named = readonly { name: string; label: string }[];
export const choices: Readonly<Record<string, Named>> = {
	blend: blends,
	costume: costumes,
	"hair.kind": hairKinds,
	"hair.hat": hats,
	"wear.top": closet.top,
	"wear.over": closet.over,
	"wear.bottom": closet.bottom,
	"wear.pattern": closet.pattern,
	"wear.necklace": closet.necklace,
	"wear.earrings": closet.earrings,
	"wear.shoulders": closet.shoulders,
	"wear.waist": closet.waist,
	"wear.shoes": closet.shoes,
	"wear.glasses": closet.glasses,
	"over.look.beard": beards,
	"over.look.brow": brows,
};
