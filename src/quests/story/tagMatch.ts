/**
 * The one tag rule the story system uses everywhere:
 * a set of tags fits when it has every "needs" tag and no "forbids" tag.
 */
export const fitsTags = (tags: readonly string[], needs: readonly string[] = [], forbids: readonly string[] = []): boolean => {
  return needs.every((tag) => tags.includes(tag)) && !forbids.some((tag) => tags.includes(tag))
}
