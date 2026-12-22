/** What each tag is called on the page, most useful first. */
const FACTS: [tag: string, label: string][] = [
  ["fast-wifi", "Fast Wi-Fi"],
  ["outlets", "Outlets"],
  ["laptop-friendly", "Laptop-friendly"],
  ["with-view", "View"],
  ["quiet", "Quiet"],
  ["parking", "Parking"],
  ["pet-friendly", "Pets welcome"],
  ["near-campus", "Near a campus"],
  ["al-fresco", "Outdoor seats"],
  ["aircon", "Aircon"],
  ["specialty", "Specialty coffee"],
  ["local-beans", "Local beans"],
  ["cozy", "Cozy"],
  ["aesthetic", "Good-looking"],
];

const WORTH_ASKING: [tag: string, label: string][] = [
  ["fast-wifi", "Wi-Fi speed"],
  ["outlets", "outlets"],
  ["parking", "parking"],
  ["aircon", "aircon"],
  ["pet-friendly", "pets"],
];

export const WORK_TAGS = ["laptop-friendly", "fast-wifi", "outlets"];

export const factLabel = (tag: string) =>
  FACTS.find(([t]) => t === tag)?.[1] ?? tag.replaceAll("-", " ");

export const goodFor = (tags: string[]) =>
  FACTS.filter(([tag]) => tags.includes(tag)).map(([, label]) => label);

/** Things people ask about that nobody has recorded for this café. */
export const notKnown = (tags: string[]) =>
  WORTH_ASKING.filter(([tag]) => !tags.includes(tag)).map(([, label]) => label);
