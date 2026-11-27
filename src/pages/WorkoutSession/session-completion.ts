let pendingCompletion: { sessionId: string; expiresAt: number } | undefined;

export function markSessionCompletion(sessionId: string) {
  pendingCompletion = { sessionId, expiresAt: performance.now() + 60_000 };
}

export function consumeSessionCompletion(sessionId: string) {
  if (pendingCompletion?.sessionId !== sessionId) return false;

  const animate = performance.now() <= pendingCompletion.expiresAt;
  pendingCompletion = undefined;
  return animate;
}
