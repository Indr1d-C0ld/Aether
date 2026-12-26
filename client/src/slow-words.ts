// Le parole scritte dentro le immagini: chi gioca in inglese le legge in inglese.
import { t } from "./i18n.ts";
import type { C, Pix } from "./pix.ts";
import { wordW as wide, write as ink } from "./towns-art.ts";
export const wordW = (w: string, step = 1) => wide(t(w), step);
export const write = (s: Pix, x: number, y: number, w: string, c: C, vertical = false) => ink(s, x, y, t(w), c, vertical);
