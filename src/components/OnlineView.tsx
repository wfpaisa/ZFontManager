import { useVirtualizer } from "@tanstack/react-virtual";
import { AnimatePresence, motion } from "motion/react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { Download, ExternalLink, Globe, RefreshCw, Settings2, X } from "lucide-react";
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { spring, springSnappy, staggerDelay } from "../design/springs";
import { SIZES, useFontStore } from "../state/fontStore";
import { useT } from "../lib/i18n";
import { licenseShort, onlineCatKey as catKey } from "../lib/onlineFilters";
import { ONLINE_GAP, onlineColumns, onlineLayout, type OnlineLayout } from "../lib/onlineLayout";
import { usePathFontCss } from "../lib/fontLoader";
import { cardFontName, useCardPreview } from "../lib/cardPreview";
import type { OnlineFamily } from "../lib/ipc";
import { NerdBrowser } from "./NerdBrowser";
import { ago } from "../lib/ago";
import { previewText } from "../lib/familyState";

export function OnlineView() {
  const t = useT();
  const enabled = useFontStore((s) => s.settings.onlineFontsEnabled);
  const source = useFontStore((s) => s.onlineSource);
  const setSource = useFontStore((s) => s.setOnlineSource);
  const setSettingsOpen = useFontStore((s) => s.setSettingsOpen);

  if (!enabled) {
    return (
      <motion.div className="empty-state" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={spring}>
        <span className="empty-tile"><Globe size={26} strokeWidth={1.5} /></span>
        <h2>{t("online.offTitle")}</h2>
        <p>{t("online.offBody")}</p>
        <button className="online-cta" onClick={() => setSettingsOpen(true)}>
          <Settings2 size={14} strokeWidth={1.5} /> {t("online.openSettings")}
        </button>
      </motion.div>
    );
  }

  return (
    <div className="online-shell">
      <div className="online-sources" role="tablist" aria-label={t("online.sources")}>
        {(["google", "nerd"] as const).map((src) => (
          <button
            key={src}
            role="tab"
            aria-selected={source === src}
            className={`online-chip${source === src ? " online-chip-on" : ""}`}
            onClick={() => setSource(src)}
          >
            {t(src === "google" ? "online.source.google" : "online.source.nerd")}
          </button>
        ))}
      </div>
      {source === "nerd" ? <NerdBrowser /> : <GoogleBrowser />}
    </div>
  );
}

function GoogleBrowser() {
  const t = useT();
  const enabled = useFontStore((s) => s.settings.onlineFontsEnabled);
  const families = useFontStore((s) => s.onlineFamilies);
  const fetchedAt = useFontStore((s) => s.onlineFetchedAt);
  const loading = useFontStore((s) => s.onlineLoading);
  const error = useFontStore((s) => s.onlineError);
  // The top bar search box is the one search field of the Online section.
  const query = useDeferredValue(useFontStore((s) => s.search).trim());
  const category = useFontStore((s) => s.onlineCategory);
  const license = useFontStore((s) => s.onlineLicense);
  const variableOnly = useFontStore((s) => s.onlineVariableOnly);
  const sort = useFontStore((s) => s.sort);
  const layout = useFontStore((s) => onlineLayout(s.viewMode));
  const detail = useFontStore((s) => s.onlineDetail);
  const detailLoading = useFontStore((s) => s.onlineDetailLoading);
  const downloading = useFontStore((s) => s.onlineDownloading);
  const progress = useFontStore((s) => s.onlineProgress);
  const previewPath = useFontStore((s) => s.onlinePreviewPath);
  const sampleText = useFontStore((s) => s.sampleText);
  const previewUppercase = useFontStore((s) => s.previewUppercase);
  const sizeIndex = useFontStore((s) => s.sizeIndex);
  const previewFamily = usePathFontCss(detail ? detail.id : null, previewPath);
  const installedFamilies = useFontStore((s) => s.fonts);

  const load = useFontStore((s) => s.loadOnlineCatalogue);
  const openFamily = useFontStore((s) => s.openOnlineFamily);
  const closeFamily = useFontStore((s) => s.closeOnlineFamily);
  const install = useFontStore((s) => s.installOnlineFamily);

  useEffect(() => {
    if (enabled && families === null && !loading) void load(false);
  }, [enabled, families, loading, load]);

  const installedNames = useMemo(
    () => new Set(installedFamilies.map((f) => f.family.toLowerCase())),
    [installedFamilies],
  );

  const visible = useMemo(() => {
    if (!families) return [];
    const q = query.toLowerCase();
    const out = families.filter((f) => {
      if (q && !f.family.toLowerCase().includes(q) && !f.id.includes(q)) return false;
      if (category && f.category !== category) return false;
      if (license && f.license !== license) return false;
      if (variableOnly && !f.variable) return false;
      return true;
    });
    // The catalogue already arrives sorted by name.
    if (sort === "styles") {
      const count = (f: OnlineFamily) => f.weights.length * f.styles.length;
      out.sort((a, b) => count(b) - count(a) || a.family.localeCompare(b.family));
    }
    return out;
  }, [families, query, category, license, variableOnly, sort]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(3);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) setCols(onlineColumns(w, layout));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [families, layout]);

  const previewSize = Math.min(SIZES[sizeIndex], layout === "cards" ? 48 : 32);
  const rowGap = ONLINE_GAP;
  // A list row is a single line; a grid tile or card also holds the name and meta lines.
  const rowHeight = Math.round(previewSize * 1.35) + (layout === "list" ? 28 : 108);
  const rowCount = Math.ceil(visible.length / cols);

  const [settled, setSettled] = useState(false);
  useEffect(() => {
    setSettled(false);
    const id = window.setTimeout(() => setSettled(true), 900);
    return () => window.clearTimeout(id);
  }, [visible]);

  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 3,
  });

  useEffect(() => {
    virtualizer.measure();
  }, [virtualizer, rowHeight, cols, visible.length]);

  if (error && !families) {
    return (
      <motion.div className="empty-state" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={spring}>
        <span className="empty-tile"><Globe size={26} strokeWidth={1.5} /></span>
        <h2>{t("online.errorTitle")}</h2>
        <p className="detail-mono">{error}</p>
        <button className="online-cta" onClick={() => void load(true)}>
          <RefreshCw size={14} strokeWidth={1.5} /> {t("online.retry")}
        </button>
      </motion.div>
    );
  }

  if (loading && !families) {
    return (
      <motion.div className="empty-state" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={spring}>
        <span className="empty-tile"><Globe size={26} strokeWidth={1.5} /></span>
        <h2>{t("online.loadingTitle")}</h2>
        <p>{t("online.loadingBody")}</p>
      </motion.div>
    );
  }

  return (
    <div className="online-view">
      <div className="online-meta">
        <span className="tabular">{t("online.showing", { shown: visible.length, total: families?.length ?? 0 })}</span>
        {fetchedAt && <span>· {ago(fetchedAt, t)}</span>}
        <button className="online-refresh" onClick={() => void load(true)} disabled={loading} aria-label={t("online.refresh")}>
          <RefreshCw size={13} strokeWidth={1.5} className={loading ? "spin" : undefined} /> {t("online.refresh")}
        </button>
        <span className="online-hosts detail-mono">{t("online.hostsLine")}</span>
      </div>

      {visible.length === 0 ? (
        <div className="empty-state" style={{ paddingTop: 48 }}>
          <h2>{t("online.noMatchTitle")}</h2>
          <p>{t("online.noMatchBody")}</p>
        </div>
      ) : (
        <div ref={scrollRef} className="online-grid-scroll">
          <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
            {virtualizer.getVirtualItems().map((vRow) => {
              const start = vRow.index * cols;
              const slice = visible.slice(start, start + cols);
              return (
                <div
                  key={vRow.key}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    height: vRow.size - rowGap,
                    transform: `translateY(${vRow.start}px)`,
                    display: "grid",
                    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                    gap: rowGap,
                  }}
                >
                  {slice.map((f, j) => (
                    <OnlineCard
                      key={f.id}
                      f={f}
                      layout={layout}
                      index={start + j}
                      animateIn={!settled}
                      installed={installedNames.has(f.family.toLowerCase())}
                      text={previewText(sampleText, f.family, previewUppercase)}
                      size={previewSize}
                      onOpen={() => void openFamily(f.id)}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <AnimatePresence>
        {(detail || detailLoading) && (
          <motion.div
            className="online-detail-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !downloading && closeFamily()}
          >
            <motion.div
              className="online-detail"
              role="dialog"
              aria-modal="true"
              aria-label={detail?.family ?? t("online.loadingTitle")}
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={springSnappy}
              onClick={(e) => e.stopPropagation()}
            >
              {detailLoading || !detail ? (
                <div className="online-detail-loading">{t("online.loadingDetail")}</div>
              ) : (
                <>
                  <div className="online-detail-head">
                    <div>
                      <h2 className="online-detail-name">{detail.family}</h2>
                      <div className="online-detail-sub">
                        {detail.designer && <span>{t("online.by", { name: detail.designer })}</span>}
                        <span>· {t(catKey(detail.category))}</span>
                        <span>· {t("online.fileCount", { count: detail.files.length })}</span>
                      </div>
                    </div>
                    <button className="search-clear" onClick={closeFamily} disabled={!!downloading} aria-label={t("online.close")}>
                      <X size={14} strokeWidth={2} />
                    </button>
                  </div>

                  <div className="online-preview" aria-live="polite">
                    {previewFamily ? (
                      <p
                        className="online-preview-text"
                        style={{ fontFamily: `"${previewFamily}"`, fontSize: SIZES[sizeIndex] }}
                      >
                        {previewText(sampleText, detail.family, previewUppercase)}
                      </p>
                    ) : (
                      <p className="online-preview-text online-preview-pending">
                        {t("online.previewLoading")}
                      </p>
                    )}
                  </div>

                  <div className="online-licence">
                    <div className="online-licence-row">
                      <span className="online-licence-name">{detail.licenseName}</span>
                      <button className="online-link" onClick={() => void openUrl(detail.licenseUrl)}>
                        {t("online.fullText")} <ExternalLink size={11} strokeWidth={1.5} />
                      </button>
                    </div>
                    {detail.reservedFontName && (
                      <div className="online-licence-rfn">
                        {t("online.reservedFontName", { name: detail.reservedFontName })}
                      </div>
                    )}
                    <div className="online-licence-copy detail-mono">{detail.copyright}</div>
                  </div>

                  <ul className="online-files">
                    {detail.files.map((f) => (
                      <li key={f.filename}>
                        <span>{f.fullName || f.postScriptName}</span>
                        <span className="detail-mono online-file-name">{f.filename}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="online-detail-foot">
                    <span className="online-source detail-mono">
                      {t("online.sourceLine", { dir: detail.sourceDir, id: detail.id.replace(/-/g, "") })}
                    </span>
                    <button
                      className="online-download"
                      onClick={() => void install(detail.id)}
                      disabled={!!downloading}
                    >
                      {downloading === detail.id ? (
                        <>
                          <RefreshCw size={14} strokeWidth={1.5} className="spin" />
                          {progress && progress.total > 0
                            ? t("online.downloadingProgress", { done: progress.done, total: progress.total })
                            : t("online.downloading")}
                        </>
                      ) : (
                        <>
                          <Download size={14} strokeWidth={1.5} /> {t("online.addToLibrary")}
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function OnlineCard({
  f,
  layout,
  index,
  animateIn,
  installed,
  text,
  size,
  onOpen,
}: {
  f: OnlineFamily;
  layout: OnlineLayout;
  index: number;
  animateIn: boolean;
  installed: boolean;
  text: string;
  size: number;
  onOpen: () => void;
}) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  const preview = useCardPreview(f.id, ref, f.subsets.includes("latin"));
  return (
    <motion.article
      ref={ref}
      className={`family-card online-card${layout === "list" ? " online-card-list" : ""}`}
      tabIndex={0}
      role="button"
      aria-label={f.family}
      initial={animateIn ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...spring, delay: staggerDelay(Math.min(index, 24)) }}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
    >
      <div className="card-head">
        <span className="card-name">{f.family}</span>
        <span className="card-spacer" />
        {f.variable && <span className="badge badge-variable">VAR</span>}
        {installed && <span className="badge online-badge-have">{t("online.inLibrary")}</span>}
      </div>
      <div className="online-card-preview" style={{ fontSize: size, height: Math.round(size * 1.35) }} aria-hidden="true">
        {preview === "loaded" ? (
          <span className="online-card-text" style={{ fontFamily: `"${cardFontName(f.id)}"` }}>
            {text}
          </span>
        ) : preview === "pending" ? (
          <span className="skeleton preview-skeleton" />
        ) : (
          <span className="online-card-none">{t("online.openForPreview")}</span>
        )}
      </div>
      <div className="online-card-meta">
        <span>{t(catKey(f.category))}</span>
        <span>· {t("online.styleCount", { count: f.weights.length * f.styles.length })}</span>
        <span>· {licenseShort(f.license)}</span>
      </div>
    </motion.article>
  );
}
