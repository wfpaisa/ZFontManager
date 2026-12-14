import { convertFileSrc } from "@tauri-apps/api/core";
import { useEffect, useState, type RefObject } from "react";
import { ipc } from "./ipc";
import { createCardQueue, type CardQueue } from "./cardQueue";

export function cardFontName(id: string): string {
  return `zfm-card-${id}`;
}

export function nerdFontName(id: string): string {
  return `zfm-nerd-${id}`;
}

async function addFont(name: string, source: string | ArrayBuffer): Promise<void> {
  const face = new FontFace(name, source);
  await face.load();
  document.fonts.add(face);
}

const cardQueue = createCardQueue(async (id) => {
  await addFont(cardFontName(id), await ipc.onlineCardPreview(id));
}, 4);

// Nerd Fonts has no small web preview: the sample is the family's unpatched
// font file, fetched into the staging folder and read from there.
const nerdQueue = createCardQueue(async (id) => {
  const path = await ipc.nerdPreview(id);
  const name = nerdFontName(id);
  try {
    await addFont(name, `url("${convertFileSrc(path)}")`);
  } catch {
    await addFont(name, await ipc.getPreviewFont(path, 0));
  }
}, 3);

// The files of the Styles list of an Online panel, so each row can be drawn in
// its own style. The key is the family id and the file name.
const SEP = "\u0000";
export function styleFontName(id: string, filename: string): string {
  return `zfm-style-${id}-${filename}`.replace(/[^\w-]/g, "_");
}

const styleQueue = createCardQueue(async (key) => {
  const [id, filename] = key.split(SEP);
  const path = await ipc.onlinePreview(id, filename);
  const name = styleFontName(id, filename);
  try {
    await addFont(name, `url("${convertFileSrc(path)}")`);
  } catch {
    await addFont(name, await ipc.getPreviewFont(path, 0));
  }
}, 3);

export type CardPreview = "pending" | "loaded" | "failed";

// Loads the sample font of an item once it scrolls into view, and lets go of
// the queue slot when it scrolls away again.
function useVisibleLoad(queue: CardQueue, id: string, ref: RefObject<Element | null>, enabled: boolean): CardPreview {
  const [, bump] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let leave: (() => void) | null = null;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        if (visible && !leave) leave = queue.want(id, () => bump((n) => n + 1));
        if (!visible && leave) {
          leave();
          leave = null;
        }
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      leave?.();
    };
  }, [queue, id, ref, enabled]);

  if (!enabled) return "failed";
  const state = queue.state(id);
  return state === "loaded" ? "loaded" : state === "failed" ? "failed" : "pending";
}

export function useCardPreview(id: string, ref: RefObject<Element | null>, enabled: boolean): CardPreview {
  return useVisibleLoad(cardQueue, id, ref, enabled);
}

export function useStyleFont(id: string, filename: string, ref: RefObject<Element | null>): CardPreview {
  return useVisibleLoad(styleQueue, `${id}${SEP}${filename}`, ref, true);
}

export function useNerdPreview(id: string, ref: RefObject<Element | null>): CardPreview {
  return useVisibleLoad(nerdQueue, id, ref, true);
}
