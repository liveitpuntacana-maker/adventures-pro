// Reserved for manual tests. Use the same address in the widget and the mail job.
export const CHAT_TEST_EMAIL = "prueba@af.test";

export function isTestChat(email?: string | null): boolean {
  return email?.trim().toLowerCase() === CHAT_TEST_EMAIL;
}
