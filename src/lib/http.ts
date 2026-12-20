export function jsonError(error: unknown, status = 400) {
  const message = error instanceof Error ? error.message : "Er ging iets mis";
  return Response.json({ error: message }, { status });
}

export async function readJson(request: Request) {
  try {
    return await request.json();
  } catch {
    throw new Error("Ongeldige JSON");
  }
}
