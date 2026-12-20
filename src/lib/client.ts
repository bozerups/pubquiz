import type { PublicGameState, Quiz } from "./types";

async function parseResponse<T>(response: Response): Promise<T> {
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || "Er ging iets mis");
  }
  return data;
}

export async function createGame(quiz: Quiz, theme?: string) {
  const response = await fetch("/api/games", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quiz, theme }),
  });
  return parseResponse<{ pin: string; hostToken: string; state: PublicGameState }>(response);
}

export async function joinGame(pin: string, name: string, playerId?: string, avatar?: string) {
  const response = await fetch(`/api/games/${pin}/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, playerId, avatar }),
  });
  return parseResponse<{ playerId: string; state: PublicGameState }>(response);
}

export async function setAvatar(pin: string, playerId: string, avatar: string) {
  const response = await fetch(`/api/games/${pin}/avatar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId, avatar }),
  });
  return parseResponse<PublicGameState>(response);
}

export async function leaveGame(pin: string, playerId: string) {
  const response = await fetch(`/api/games/${pin}/leave`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId }),
  });
  return parseResponse<PublicGameState>(response);
}

export async function markReady(pin: string, playerId: string) {
  const response = await fetch(`/api/games/${pin}/ready`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId }),
  });
  return parseResponse<PublicGameState>(response);
}

export async function reactToLeaderboard(
  pin: string,
  playerId: string,
  value: "up" | "down",
) {
  const response = await fetch(`/api/games/${pin}/react`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId, value }),
  });
  return parseResponse<PublicGameState>(response);
}

export async function submitAnswer(pin: string, playerId: string, answerId: string) {
  const response = await fetch(`/api/games/${pin}/answer`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId, answerId }),
  });
  return parseResponse<PublicGameState>(response);
}

export async function hostAction(
  pin: string,
  hostToken: string,
  action: string,
  autoAdvance?: boolean,
  playerId?: string,
  theme?: string,
) {
  const response = await fetch(`/api/games/${pin}/host`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ hostToken, action, autoAdvance, playerId, theme }),
  });
  return parseResponse<PublicGameState>(response);
}

export async function fetchNetwork() {
  const response = await fetch("/api/network");
  return parseResponse<{ addresses: string[]; port: string }>(response);
}

export function subscribeToGame(
  pin: string,
  query: Record<string, string>,
  onState: (state: PublicGameState) => void,
  onError: (message: string) => void,
) {
  const params = new URLSearchParams(query);
  const source = new EventSource(`/api/games/${pin}/events?${params.toString()}`);
  source.onmessage = (event) => {
    onState(JSON.parse(event.data) as PublicGameState);
  };
  source.onerror = () => {
    if (source.readyState === EventSource.CLOSED) {
      onError("Verbinding verbroken. Probeer de pagina te vernieuwen.");
    }
  };
  return () => source.close();
}
