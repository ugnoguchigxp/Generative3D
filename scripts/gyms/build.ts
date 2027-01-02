/** The page on which halls are tried out, in one file that opens without a server. */
import { pageIn } from "../stadiums/build";

export const gymPage = () => pageIn(import.meta.dir);
