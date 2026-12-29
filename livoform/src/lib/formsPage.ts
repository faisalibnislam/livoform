/** Forms sent at a time; more come as the list is scrolled. */
export const FORMS_PAGE = 50;

/**
 * What the Forms page, the dashboard and the templates page all open with, so
 * the server's copy for the first paint (app/layout.tsx) fits each of them.
 */
export const FIRST_FORMS = { filter: "all", sort: "updated", limit: FORMS_PAGE } as const;
