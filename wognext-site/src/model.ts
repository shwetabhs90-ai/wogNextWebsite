// The savings model. The readout and the hour counter's drums both read from here.
export const WEEKS = 46;

export type Inputs = { people: number; hours: number; rate: number };

export const SLIDERS = {
  people: { label: "People who will use AI", min: 5, max: 500, step: 5, start: 25 },
  hours: { label: "Hours saved per person each week", min: 1, max: 6, step: 0.5, start: 2 },
  rate: { label: "Cost of a working hour in ₹", min: 200, max: 3000, step: 50, start: 600 },
} as const;

export const START: Inputs = {
  people: SLIDERS.people.start,
  hours: SLIDERS.hours.start,
  rate: SLIDERS.rate.start,
};

export function hoursPerYear({ people, hours }: Inputs) {
  return WEEKS * people * hours;
}

export function valuePerYear(inputs: Inputs) {
  return hoursPerYear(inputs) * inputs.rate;
}

const fmt = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
export const formatNumber = (n: number) => fmt.format(Math.round(n));
export const formatRupees = (n: number) => `₹${fmt.format(Math.round(n))}`;

/** The note the Savings button writes into the contact form, in the visitor's voice. They can edit it. */
export function planNote(inputs: Inputs) {
  return (
    `I tried your calculator with ${inputs.people} people saving ${inputs.hours} hours a week each, ` +
    `at ${formatRupees(inputs.rate)} an hour. ` +
    `It came to ${formatNumber(hoursPerYear(inputs))} hours saved and ${formatRupees(valuePerYear(inputs))} a year.`
  );
}
