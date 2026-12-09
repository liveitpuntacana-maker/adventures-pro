/** One cookie per invite, so a shared computer can hold several students' edit keys. */
export function editCookieName(ref: string) {
  return `jc2_${ref.replace(/[^A-Za-z0-9_-]/g, "")}`;
}
