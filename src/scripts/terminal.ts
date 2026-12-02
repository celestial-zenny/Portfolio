import { gsap } from "gsap";
import { site, type Project } from "@/data/site";

type Tone = "out" | "hi" | "amber" | "err";
type Line = string | [string, Tone];

const SECTIONS = {
  projects: "projects",
  labs: "labs",
  now: "now",
  contact: "contact",
} as const;

const COMMANDS: Record<string, string> = {
  help: "list commands",
  whoami: "who runs this machine",
  projects: "things I've built",
  labs: "security labs and write-ups",
  stack: "tools I use",
  now: "what I'm doing now",
  contact: "how to reach me",
  writeups: "how I built things",
  "cat <name>": "details on a project",
  "open <name>": "open a project's link",
  clear: "clear the screen",
};

const COMMAND_NAMES = [
  "help", "whoami", "projects", "ls", "labs", "stack", "now", "contact",
  "writeups", "cat", "open", "clear", "sudo", "ctf", "submit",
];

// ---------- ctf ----------
// Only the SHA-256 of the flag ships; the flag itself is never in the bundle.
const FLAG_SHA256 = "a1d429f03d60a768fb3938336c4cbf69e82375169dc7e8b2552139f45d55e7fe";
const HIDDEN_FILE = ".piece3";
const HIDDEN_CONTENT = "oh1yq_1g";

async function sha256(text: string): Promise<string | null> {
  if (!window.crypto?.subtle) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function initTerminal() {
  const root = document.querySelector<HTMLElement>("[data-term]");
  if (!root) return;

  const body = root.querySelector<HTMLElement>("[data-term-body]")!;
  const log = root.querySelector<HTMLElement>("[data-log]")!;
  const input = root.querySelector<HTMLInputElement>("[data-cmd]")!;
  const bootCmd = root.querySelector<HTMLElement>("[data-boot-cmd]")!;
  const cursor = root.querySelector<HTMLElement>("[data-boot-cursor]")!;
  const intro = root.querySelector<HTMLElement>("[data-intro]")!;
  const prompt = root.querySelector<HTMLElement>("[data-prompt]")!;
  const quick = root.querySelector<HTMLElement>("[data-quick]")!;

  const history: string[] = [];
  let historyIndex = 0;

  // ---------- output ----------

  // Every line is written with textContent: nothing typed here is parsed as HTML.
  function print(lines: Line[]) {
    for (const line of lines) {
      const p = document.createElement("p");
      const [text, tone] = typeof line === "string" ? [line, "out" as Tone] : line;
      p.className = tone;
      p.textContent = text;
      log.appendChild(p);
    }
    log.scrollTop = log.scrollHeight;
  }

  function echo(raw: string) {
    const p = document.createElement("p");
    p.className = "in";
    const ps1 = document.createElement("span");
    ps1.className = "ps1";
    ps1.textContent = "guest@kelechi:~$ ";
    p.append(ps1, document.createTextNode(raw));
    log.appendChild(p);
  }

  function goTo(id: string) {
    const section = document.getElementById(id);
    if (!section) return;
    const heading = section.querySelector<HTMLElement>("h2");
    section.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
    heading?.focus({ preventScroll: true });
  }

  const pad = (s: string, n: number) => s + " ".repeat(Math.max(1, n - s.length));

  function findProject(name: string): Project | undefined {
    const q = name.toLowerCase();
    return site.projects.find((p) => p.name.toLowerCase() === q);
  }

  // ---------- commands ----------

  function run(raw: string) {
    const trimmed = raw.trim();
    echo(trimmed);
    if (!trimmed) return;

    history.push(trimmed);
    historyIndex = history.length;

    const [cmd, ...args] = trimmed.split(/\s+/);
    const command = cmd.toLowerCase();

    switch (command) {
      case "help":
        print([
          ...Object.entries(COMMANDS).map(([c, d]): Line => [`  ${pad(c, 14)}${d}`, "out"]),
          ["  Up and Down step through history. Tab completes.", "out"],
        ]);
        break;

      case "whoami":
        print([
          [site.name, "amber"],
          [`${site.headline}, ${site.location}.`, "hi"],
          site.focus,
        ]);
        window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" });
        break;

      case "projects":
      case "ls": {
        const all = command === "ls" && args.some((a) => /^-\w*a/.test(a));
        if (all) print([[`  .  ..  ${HIDDEN_FILE}`, "hi"]]);
        print(site.projects.map((p): Line => [`  [${pad(p.type + "]", 6)}${p.name}`, "hi"]));
        print(["Run cat <name> for details, or open <name> to visit one."]);
        if (!all) goTo(SECTIONS.projects);
        break;
      }

      case "cat": {
        const name = args[0];
        if (!name) {
          print([["usage: cat <name>", "err"]]);
          break;
        }
        if (name === HIDDEN_FILE) {
          print([[HIDDEN_CONTENT, "amber"], "Shifted, not encrypted. Thirteen places, to be exact."]);
          break;
        }
        const project = findProject(name);
        if (!project) {
          print([[`cat: ${name}: No such file or directory`, "err"]]);
          break;
        }
        print([
          [`${project.name}  [${project.type}]`, "amber"],
          [project.summary, "hi"],
          `  ${pad("stack", 10)}${project.stack.join(", ")}`,
          `  ${pad("status", 10)}${project.status}`,
          ...(project.writeup ? [`  ${pad("write-up", 10)}/writeups/${project.writeup}/`] : []),
          ...(project.visit ? [`  ${pad("visit", 10)}${project.visit}`] : []),
          ...(project.source ? [`  ${pad("source", 10)}${project.source}`] : []),
        ]);
        break;
      }

      case "writeups":
        print(["opening /writeups/ ..."]);
        window.location.assign("/writeups/");
        break;

      case "ctf":
        print([
          ["There's a flag hidden on this site.", "amber"],
          "It comes in three pieces: kelechi{1 + 2 + 3}",
          "Piece one is where crawlers are told not to go.",
          "Submit it with: submit <flag>",
          "Nothing you do here is logged or sent anywhere.",
        ]);
        break;

      case "submit": {
        const guess = args.join(" ");
        if (!guess) {
          print([["usage: submit <flag>", "err"]]);
          break;
        }
        sha256(guess).then((hash) => {
          if (hash === null) print([["submit needs a secure (https) connection.", "err"]]);
          else if (hash === FLAG_SHA256)
            print([
              ["Flag accepted. All three pieces.", "amber"],
              `Tell me how you got it: ${site.email} (subject: ctf).`,
            ]);
          else print([["Wrong flag.", "err"], "Check the format: kelechi{...}"]);
        });
        break;
      }

      case "labs":
        print(site.labs.map((l): Line => [`  ${l.title}`, "hi"]));
        goTo(SECTIONS.labs);
        break;

      case "now":
        print(site.now.map((r): Line => [`  ${r.role}, ${r.org}`, "hi"]));
        goTo(SECTIONS.now);
        break;

      case "stack":
        print([
          ["security", "amber"],
          `  ${site.stack.security.join(", ")}`,
          ["build", "amber"],
          `  ${site.stack.build.join(", ")}`,
        ]);
        break;

      case "contact":
        print([[site.email, "amber"], ...site.links.map((l): Line => `  ${pad(l.label, 10)}${l.handle}`)]);
        goTo(SECTIONS.contact);
        break;

      case "open": {
        const name = args[0];
        if (!name) {
          print([["usage: open <name>", "err"], `projects: ${site.projects.map((p) => p.name).join(", ")}`]);
          break;
        }
        const project = findProject(name);
        if (!project) {
          print([[`open: ${name}: no such project`, "err"], "Run projects to list them."]);
          break;
        }
        const url = project.visit ?? project.source;
        if (!url) {
          print([`${project.name} has no public link yet.`]);
          goTo(SECTIONS.projects);
          break;
        }
        const opened = window.open(url, "_blank", "noopener,noreferrer");
        print([opened === null ? `Pop-up blocked. ${url}` : `opening ${url}`]);
        break;
      }

      case "clear":
        log.replaceChildren();
        break;

      case "sudo":
        print([["guest is not in the sudoers file. This incident will be reported.", "err"]]);
        break;

      default:
        print([[`${command}: command not found`, "err"], "Run help to see what works."]);
    }
  }

  function complete() {
    const value = input.value;
    const parts = value.split(/\s+/);
    if (parts.length <= 1) {
      const matches = COMMAND_NAMES.filter((c) => c.startsWith(value.toLowerCase()));
      if (matches.length === 1) input.value = matches[0] + (["open", "cat", "submit"].includes(matches[0]) ? " " : "");
      else if (matches.length > 1) print([matches.join("  ")]);
    } else if (["open", "cat"].includes(parts[0].toLowerCase())) {
      const partial = (parts[1] ?? "").toLowerCase();
      const matches = site.projects.map((p) => p.name).filter((n) => n.startsWith(partial));
      if (matches.length === 1) input.value = `${parts[0].toLowerCase()} ${matches[0]}`;
      else if (matches.length > 1) print([matches.join("  ")]);
    }
  }

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      run(input.value);
      input.value = "";
    } else if (e.key === "ArrowUp") {
      if (!history.length) return;
      e.preventDefault();
      historyIndex = Math.max(0, historyIndex - 1);
      input.value = history[historyIndex];
      requestAnimationFrame(() => input.setSelectionRange(input.value.length, input.value.length));
    } else if (e.key === "ArrowDown") {
      if (!history.length) return;
      e.preventDefault();
      historyIndex = Math.min(history.length, historyIndex + 1);
      input.value = history[historyIndex] ?? "";
    } else if (e.key === "Tab" && input.value.trim()) {
      // Tab completes only when there is something to complete,
      // so an empty prompt never traps keyboard focus.
      e.preventDefault();
      complete();
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      log.replaceChildren();
    }
  });

  root.querySelectorAll<HTMLButtonElement>("[data-run]").forEach((button) => {
    button.addEventListener("click", () => run(button.dataset.run!));
  });

  // Clicking empty space in the terminal puts the caret in the prompt.
  body.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    if (target.closest("a, button, input") || window.getSelection()?.toString()) return;
    input.focus({ preventScroll: true });
  });

  // Typing anywhere on the page while nothing is focused lands in the prompt.
  document.addEventListener("keydown", (e) => {
    const active = document.activeElement;
    if (active && active !== document.body) return;
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    const rect = root.getBoundingClientRect();
    if (rect.bottom < 0) return; // only while the terminal is on screen
    input.focus({ preventScroll: true });
  });

  boot({ bootCmd, cursor, intro, log, prompt, quick });
}

// ---------- the boot sequence (the page's one orchestrated animation) ----------

function boot(els: {
  bootCmd: HTMLElement;
  cursor: HTMLElement;
  intro: HTMLElement;
  log: HTMLElement;
  prompt: HTMLElement;
  quick: HTMLElement;
}) {
  const { bootCmd, cursor, intro, log, prompt, quick } = els;
  const held = [bootCmd, intro, log, prompt, quick];
  const word = bootCmd.textContent ?? "whoami";

  const mm = gsap.matchMedia();

  mm.add(
    { motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
    (ctx) => {
      // Take over from the CSS fallback.
      held.forEach((el) => (el.style.animation = "none"));

      if (ctx.conditions?.reduce) {
        gsap.set(held, { visibility: "visible" });
        return;
      }

      const name = intro.querySelector<HTMLElement>("[data-name]");
      const meta = intro.querySelector<HTMLElement>("[data-meta]");
      const bio = intro.querySelector<HTMLElement>("[data-bio]");
      const photo = intro.querySelector<HTMLElement>("[data-photo]");
      const typed = { n: 0 };

      bootCmd.textContent = "";
      gsap.set([bootCmd, log], { visibility: "visible" });
      gsap.set(cursor, { visibility: "visible" });
      gsap.set([intro, prompt, quick], { visibility: "visible" });
      gsap.set([name, meta, bio, prompt, quick], { autoAlpha: 0 });
      if (photo) gsap.set(photo, { clipPath: "inset(0 0 100% 0)" });

      const blink = gsap.to(cursor, { opacity: 0, duration: 0.5, repeat: -1, yoyo: true, ease: "steps(1)" });

      const tl = gsap.timeline({ delay: 0.35, defaults: { ease: "expo.out" } });
      tl.to(typed, {
        n: word.length,
        duration: word.length * 0.075,
        ease: "none",
        onUpdate: () => (bootCmd.textContent = word.slice(0, Math.round(typed.n))),
      })
        .add(() => {
          blink.kill();
          gsap.set(cursor, { opacity: 1, visibility: "hidden" });
        }, "+=0.25")
        // The name prints in: a stepped wipe, then the glow settles.
        .fromTo(
          name,
          { autoAlpha: 1, clipPath: "inset(0 100% 0 0)", textShadow: "0 0 0em rgba(255,181,71,0)" },
          { clipPath: "inset(0 0% 0 0)", duration: 0.55, ease: "steps(14)" },
        )
        .to(
          name,
          {
            textShadow: "0 0 0.18em rgba(255,181,71,0.38), 0 0 0.6em rgba(255,181,71,0.14)",
            duration: 0.9,
            clearProps: "clipPath,textShadow",
          },
          ">-0.1",
        )
        .to(photo ?? {}, { clipPath: "inset(0 0 0% 0)", duration: 0.7, ease: "steps(10)", clearProps: "clipPath" }, "<-0.25")
        .to(meta, { autoAlpha: 1, duration: 0.5 }, "<+0.1")
        .to(bio, { autoAlpha: 1, duration: 0.6 }, "<+0.12")
        .to([prompt, quick], { autoAlpha: 1, duration: 0.5, stagger: 0.08, clearProps: "opacity,visibility" }, "<+0.2");

      return () => {
        blink.kill();
        tl.kill();
      };
    },
  );
}
