/** The enlarged master glyph receives the catalog glyph; size cuts stay separate. */
export function iconDetailTarget(path: string) {
  return /^\/icons\/(?:(?:life|frosted)\/)?[^/]+\/?$/.test(path) && !['/icons/life', '/icons/frosted', '/icons/guide', '/icons/life/guide', '/icons/morph'].includes(path.replace(/\/$/, ''))
    ? '.icon-detail-specimen > svg'
    : undefined;
}
