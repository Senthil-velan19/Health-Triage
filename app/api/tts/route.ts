import { NextRequest, NextResponse } from "next/server";

const ALLOWED_LANGS = new Set(["en", "ta", "es", "fr", "hi", "sw"]);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lang = (searchParams.get("lang") || "en").toLowerCase().trim();
  const text = (searchParams.get("text") || "").trim();

  if (!ALLOWED_LANGS.has(lang)) {
    return NextResponse.json(
      { error: `Unsupported language code: ${lang}` },
      { status: 400 }
    );
  }

  if (!text || text.length > 220) {
    return NextResponse.json(
      { error: "Text must be between 1 and 220 characters." },
      { status: 400 }
    );
  }

  const upstreamUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
    lang
  )}&q=${encodeURIComponent(text)}`;

  try {
    const res = await fetch(upstreamUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Referer: "https://translate.google.com/",
      },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Upstream TTS returned status ${res.status}` },
        { status: 502 }
      );
    }

    const audioBuffer = await res.arrayBuffer();
    if (!audioBuffer || audioBuffer.byteLength < 100) {
      return NextResponse.json(
        { error: "Upstream TTS returned empty audio payload." },
        { status: 502 }
      );
    }

    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Unable to reach upstream TTS service (device may be offline).",
        details: (err as Error).message,
      },
      { status: 503 }
    );
  }
}
