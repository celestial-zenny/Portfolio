// Tier two of the terminal CTF. Every stage ships as AES-256-GCM ciphertext; the key is derived
// from the answer to the stage before it, so there is nothing to read in this bundle.
import chain from "@/data/ctf2.json";

export type Tone = "out" | "hi" | "amber" | "err";

export interface Stage {
  stage: number;
  title: string;
  lines: [string, Tone][];
  hint: string[];
  file?: { name: string; content: string };
}

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function open(answer: string, blob: (typeof chain.stages)[number]): Promise<Stage | null> {
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey("raw", enc.encode(answer), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: bytes(blob.salt), iterations: chain.iterations },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(blob.iv) }, key, bytes(blob.ct));
    return JSON.parse(new TextDecoder().decode(plain)) as Stage;
  } catch {
    return null; // wrong key: the GCM tag doesn't verify
  }
}

/** Tries an answer against every stage, so a reload can resume from any answer. */
export async function unlock(answer: string): Promise<Stage | null> {
  const normalized = answer.trim().toLowerCase();
  const results = await Promise.all(chain.stages.map((blob) => open(normalized, blob)));
  return results.find((r) => r !== null) ?? null;
}

export const kdfLabel = `${chain.kdf}, ${(chain.iterations / 1000).toFixed(0)}k rounds -> ${chain.cipher}`;

/** Scrambles text into place. Instant when the visitor prefers reduced motion. */
export function scramble(el: HTMLElement, text: string, reduced: boolean, ms = 700) {
  if (reduced) {
    el.textContent = text;
    return;
  }
  const glyphs = "!<>-_\\/[]{}=+*^?#0123456789abcdef";
  const startAt = performance.now();
  const frame = (now: number) => {
    const p = Math.min(1, (now - startAt) / ms);
    const fixed = Math.floor(text.length * p);
    let out = text.slice(0, fixed);
    for (let i = fixed; i < text.length; i++) out += text[i] === " " ? " " : glyphs[Math.floor(Math.random() * glyphs.length)];
    el.textContent = out;
    if (p < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/** Saves a decrypted artifact. Built in memory; nothing is fetched. */
export function download(file: { name: string; content: string }) {
  const url = URL.createObjectURL(new Blob([file.content], { type: "text/plain" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
