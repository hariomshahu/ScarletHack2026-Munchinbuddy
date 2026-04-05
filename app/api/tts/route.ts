import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

const VOICE_ID = process.env.ELEVENLABS_VOICE_ID ?? "pFZP5JQG7iQjIQuC4Bku";

let client: ElevenLabsClient | null = null;
function getClient() {
  if (!client && process.env.ELEVENLABS_API_KEY) {
    client = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });
  }
  return client;
}

export async function POST(req: Request) {
  try {
    const { text } = (await req.json()) as { text?: string };
    if (!text?.trim()) {
      return new Response(JSON.stringify({ error: "No text" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const el = getClient();
    if (!el) {
      return new Response(JSON.stringify({ error: "Not configured" }), {
        status: 503,
        headers: { "Content-Type": "application/json" },
      });
    }

    const audio = await el.textToSpeech.convert(VOICE_ID, {
      text: text.slice(0, 500),
      modelId: "eleven_multilingual_v2",
      outputFormat: "mp3_44100_128",
    });

    const chunks: Uint8Array[] = [];
    for await (const chunk of audio) {
      chunks.push(chunk);
    }
    const buffer = Buffer.concat(chunks);

    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (e) {
    console.error("TTS error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "TTS failed" }),
      { status: 502, headers: { "Content-Type": "application/json" } },
    );
  }
}
