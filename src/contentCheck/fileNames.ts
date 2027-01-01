/**
 * A small helper for naming data files in messages: the checks get files by their path (from
 * import.meta.glob, like "./data/noelani-1.json"), but a message names just the file.
 */

/** A file's name without its folders ("./data/noelani-1.json" is "noelani-1.json"). */
export const fileNameOf = (path: string): string => path.replace(/^.*\//, '')
