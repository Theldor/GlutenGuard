function messageForStatus(status: number): string {
  if (status === 400) return "The AI service couldn't use that. If you added photos, try retaking them or using JPG or PNG files.";
  if (status === 401 || status === 403) return "The AI service rejected this app's access key. Scanning and chat are unavailable for now.";
  if (status === 413) return "Those photos are too large to send. Try fewer photos.";
  if (status === 429) return "The AI service is busy or over its limit. Wait a minute and try again.";
  return "The AI service had a problem. Try again in a minute.";
}

/** Sends a chat request. Every error it throws is safe to show to the user. */
export async function chatCompletion(
  messages: unknown[],
  maxTokens: number,
): Promise<{ text: string; truncated: boolean }> {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
  if (!apiKey) throw new Error("Scanning and chat aren't set up in this version of the app.");

  let response: Response;
  try {
    response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: "gpt-4o", messages, max_tokens: maxTokens }),
    });
  } catch {
    throw new Error("Can't reach the AI service. Check your connection and try again.");
  }
  if (!response.ok) throw new Error(messageForStatus(response.status));

  const data = await response.json().catch(() => null);
  const choice = data?.choices?.[0];
  const text = choice?.message?.content;
  if (typeof text !== "string" || !text.trim())
    throw new Error("The AI service sent back an empty answer. Try again.");
  return { text, truncated: choice.finish_reason === "length" };
}
