/** Names a cached home, so a host's changes can clear it at once. */
export function homeTag(id: string): string {
  return `home-${id}`;
}
