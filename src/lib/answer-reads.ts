const inFlight = new Set<Promise<unknown>>();

export function trackAnswerRead(read: Promise<unknown>): Promise<unknown> {
  inFlight.add(read);
  void read.finally(() => inFlight.delete(read));
  return read;
}

export async function answerReadsSettled(): Promise<void> {
  await Promise.allSettled([...inFlight]);
}
