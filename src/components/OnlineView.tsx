import { AnimatePresence, motion } from "motion/react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { Download, ExternalLink, Globe, RefreshCw, Settings2, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef } from "react";
import { spring, springSnappy } from "../design/springs";
import { SIZES, useFontStore } from "../state/fontStore";
import { useT } from "../lib/i18n";
import { licenseShort, onlineCatKey as catKey } from "../lib/onlineFilters";
import { coverHue } from "../lib/coverGrid";
import { onlineLayout } from "../lib/onlineLayout";
import { OnlineInstall } from "./OnlineInstall";
import { OnlineScroller } from "./OnlineScroller";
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

  const size = SIZES[sizeIndex];
  const cardEstimate = 120 + size * 1.5;
  const rowSample = Math.min(size, 28);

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
        <OnlineScroller
          items={visible}
          layout={layout}
          getKey={(f) => f.id}
          cardEstimate={cardEstimate}
          listClass="online-cols"
          listRowHeight={Math.max(44, Math.round(rowSample * 1.35) + 18)}
          listHeader={
            <>
              <span>{t("list.family")}</span>
              <span>{t("top.sampleAria")}</span>
              <span className="col-styles">{t("list.styles")}</span>
              <span>{t("online.categories")}</span>
              <span>{t("detail.license")}</span>
              <span />
            </>
          }
          renderCard={(f) => (
            <OnlineCard
              f={f}
              installed={installedNames.has(f.family.toLowerCase())}
              text={previewText(sampleText, f.family, previewUppercase)}
              size={size}
              onOpen={() => void openFamily(f.id)}
            />
          )}
          renderRow={(f) => (
            <OnlineRow
              f={f}
              installed={installedNames.has(f.family.toLowerCase())}
              text={previewText(sampleText, f.family, previewUppercase)}
              size={rowSample}
              busy={downloading === f.id}
              locked={!!downloading}
              onOpen={() => void openFamily(f.id)}
              onInstall={() => void install(f.id)}
            />
          )}
          renderTile={(f) => (
            <OnlineTile
              f={f}
              installed={installedNames.has(f.family.toLowerCase())}
              text={previewText(sampleText, f.family, previewUppercase)}
              size={size}
              onOpen={() => void openFamily(f.id)}
            />
          )}
        />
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

function openKeys(onOpen: () => void) {
  return (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onOpen();
    }
  };
}

function styleTotal(f: OnlineFamily): number {
  return f.weights.length * f.styles.length;
}

interface OnlineItemProps {
  f: OnlineFamily;
  installed: boolean;
  onOpen: () => void;
}

// The sample line shared by the wide card and the cover tile. The font is a
// small preview file fetched when the item scrolls into view.
function useSample(f: OnlineFamily, ref: React.RefObject<Element | null>) {
  return useCardPreview(f.id, ref, f.subsets.includes("latin"));
}

// Same look as the library's FamilyCard: one wide card per family.
function OnlineCard({ f, installed, text, size, onOpen }: OnlineItemProps & { text: string; size: number }) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  const preview = useSample(f, ref);
  return (
    <motion.article
      ref={ref}
      className="family-card"
      tabIndex={0}
      role="button"
      aria-label={f.family}
      onClick={onOpen}
      onKeyDown={openKeys(onOpen)}
      whileHover={{ y: -1 }}
      transition={spring}
    >
      <header className="card-head">
        {f.variable && <span className="badge badge-variable">VAR</span>}
        <span className="card-name">{f.family}</span>
        <span className="card-count tabular">{t("online.styleCount", { count: styleTotal(f) })}</span>
        <span className="card-spacer" />
        <span className="card-count">
          {t(catKey(f.category))} · {licenseShort(f.license)}
        </span>
        {installed && <span className="badge online-badge-have">{t("online.inLibrary")}</span>}
      </header>
      <div className="card-preview-wrap">
        <div className="card-preview" style={{ minHeight: size * 1.35 }}>
          {preview === "loaded" ? (
            <p className="preview-text" style={{ fontFamily: `"${cardFontName(f.id)}"`, fontSize: size }}>
              {text}
            </p>
          ) : preview === "pending" ? (
            <span className="skeleton preview-skeleton" style={{ height: size * 1.1 }} />
          ) : (
            <p className="preview-text preview-failed">{t("online.openForPreview")}</p>
          )}
        </div>
      </div>
    </motion.article>
  );
}

// The library's FontList row, plus a sample in the font and an install button.
function OnlineRow({
  f,
  installed,
  text,
  size,
  busy,
  locked,
  onOpen,
  onInstall,
}: OnlineItemProps & { text: string; size: number; busy: boolean; locked: boolean; onInstall: () => void }) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  const preview = useSample(f, ref);
  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      className="list-row online-cols"
      role="button"
      tabIndex={0}
      aria-label={f.family}
      style={{ width: "100%", height: "100%" }}
      onClick={onOpen}
      onKeyDown={openKeys(onOpen)}
    >
      <span className="row-name">
        {f.variable && <span className="badge badge-variable row-badge">VAR</span>}
        {f.family}
      </span>
      <span className="col-sample" aria-hidden="true">
        {preview === "loaded" ? (
          <span style={{ fontFamily: `"${cardFontName(f.id)}"`, fontSize: size }}>{text}</span>
        ) : preview === "pending" ? (
          <span className="skeleton preview-skeleton" style={{ height: size, width: "60%" }} />
        ) : (
          <span className="online-card-none">{t("online.openForPreview")}</span>
        )}
      </span>
      <span className="col-styles tabular">{styleTotal(f)}</span>
      <span className="col-text">{t(catKey(f.category))}</span>
      <span className="col-text">{licenseShort(f.license)}</span>
      <span className="col-status">
        <OnlineInstall installed={installed} busy={busy} locked={locked} onInstall={onInstall} />
      </span>
    </div>
  );
}

// Same look as the library's cover tiles.
function OnlineTile({ f, installed, text, size, onOpen }: OnlineItemProps & { text: string; size: number }) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  const preview = useSample(f, ref);
  return (
    <article
      ref={ref}
      className="cover-card"
      tabIndex={0}
      role="button"
      aria-label={f.family}
      onClick={onOpen}
      onKeyDown={openKeys(onOpen)}
    >
      <div className="cover-art" style={{ ["--cover-hue" as string]: coverHue(f.family) }}>
        {preview === "loaded" ? (
          <span
            className="cover-specimen"
            style={{ fontFamily: `"${cardFontName(f.id)}"`, fontSize: Math.min(size, 44) }}
          >
            {text}
          </span>
        ) : preview === "pending" ? (
          <span className="skeleton preview-skeleton" style={{ width: "70%" }} />
        ) : (
          <span className="online-card-none">{t("online.openForPreview")}</span>
        )}
      </div>
      <footer className="cover-foot">
        <div className="cover-titles">
          <span className="card-name">{f.family}</span>
          <span className="cover-meta tabular">{t("online.styleCount", { count: styleTotal(f) })}</span>
        </div>
        {f.variable && <span className="badge badge-variable">VAR</span>}
        {installed && <span className="badge online-badge-have">{t("online.inLibrary")}</span>}
      </footer>
    </article>
  );
}
