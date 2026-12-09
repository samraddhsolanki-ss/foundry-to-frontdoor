/** Turn any thrown value into a short, user-friendly message. */
export function errMsg(e: unknown, fallback = "Something went wrong. Please try again."): string {
  let raw = "";
  if (e instanceof Error) raw = e.message;
  else if (e && typeof e === "object" && "message" in e && typeof (e as { message: unknown }).message === "string")
    raw = (e as { message: string }).message;
  else if (typeof e === "string") raw = e;
  if (!raw) return fallback;
  if (/failed to fetch|network|load failed|fetch failed/i.test(raw))
    return "Network problem. Check your connection and try again.";
  if (/jwt|token.*expired|not authenticated|session/i.test(raw))
    return "Your session expired. Please sign in again.";
  if (/duplicate key|unique constraint/i.test(raw)) return "That entry already exists.";
  if (/row-level security|permission denied/i.test(raw))
    return "You don't have permission to do that.";
  return raw;
}

export function toError(e: { message: string }): Error {
  return new Error(e.message);
}
