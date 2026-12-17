// Your own drawings. Claude adds new scenery and props here, and every story can use them by name.
// Stand them on y = 0, up is minus. k.f = body colour, k.e = lit edge, k.d = dark parts, k.l = lamp light, k.t = time, k.n = a number that differs per copy.
import React from 'react';
import type {K} from './items';

export const MY_ITEMS: Record<string, (k: K) => React.ReactNode> = {
};
