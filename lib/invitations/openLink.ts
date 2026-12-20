/**
 * Open invitation links: one link anyone can be sent, with no guest's name on
 * it. They are stored as a guest row (invitations need a guest) whose `notes`
 * carries this marker, so no schema change is needed. Its display_name is an
 * admin-only label and is never shown to whoever opens the link.
 */
export const OPEN_LINK_NOTE = "open-link";

export function isOpenLinkNote(notes: string | null | undefined): boolean {
  return notes === OPEN_LINK_NOTE;
}
