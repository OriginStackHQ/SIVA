export async function waitForEngine(url: string, token: string) {
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(url + "/health", { headers: { "x-engine-token": token } });
      if (r.ok) return;
    } catch { /* not up yet */ }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Engine did not start. See engine.log");
}
