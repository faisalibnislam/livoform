/**
 * The company that operates Livoform. One place for the name, website and
 * postal address, read by the site footer, the legal pages, the contact page,
 * the structured data, llms.txt, Livoform AI's site knowledge and the email
 * footer (Convex imports this file too, so keep it free of Next.js and env).
 */
export const OPERATOR = {
  name: "Space Cherries LLC",
  url: "https://www.spacecherries.com",
  /** How the website is written in running text. */
  site: "www.spacecherries.com",
  street: "5242 Elbetee Lane",
  city: "Alexandria",
  region: "VA",
  postalCode: "22312",
  country: "USA",
  countryCode: "US",
} as const;

/** "5242 Elbetee Lane, Alexandria, VA 22312, USA" */
export const OPERATOR_ADDRESS = `${OPERATOR.street}, ${OPERATOR.city}, ${OPERATOR.region} ${OPERATOR.postalCode}, ${OPERATOR.country}`;

/** "Livoform is operated by Space Cherries LLC, 5242 Elbetee Lane, Alexandria, VA 22312, USA." */
export const OPERATOR_LINE = `Livoform is operated by ${OPERATOR.name}, ${OPERATOR_ADDRESS}.`;
