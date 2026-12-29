/**
 * classNames: builds the text for an element's `className` from a base
 * class and any extra classes that are switched on.
 *
 * In React, `className` is one string of CSS classes separated by spaces,
 * like "small-button small-button-picked". Writing
 * `isPicked ? 'small-button small-button-picked' : 'small-button'` for every
 * button repeats the base class; this says the same thing once:
 * `classNames('small-button', isPicked && 'small-button-picked')`.
 */

/** The classes that are switched on, joined with spaces. `false`, `null`, `undefined` and '' are left out. */
export const classNames = (...classes: (string | false | null | undefined)[]): string => {
  return classes.filter(Boolean).join(' ')
}
