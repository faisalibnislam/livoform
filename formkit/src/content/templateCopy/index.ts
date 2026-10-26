import { EXTRA_COPY } from "./extra";
import { HEALTH_COPY } from "./health";
import { LEGAL_COPY } from "./legal";
import { TECH_COPY } from "./tech";
import { TRADES_COPY } from "./trades";

/**
 * Site copy for the templates by industry, in the same order as their app
 * definitions (convex/model/templates/). Each is built with `fromApp`, so its
 * questions, pages and what it sets up come from the form it really makes.
 */
export const INDUSTRY_TEMPLATES = [...HEALTH_COPY, ...TRADES_COPY, ...LEGAL_COPY, ...TECH_COPY, ...EXTRA_COPY];
