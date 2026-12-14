import { motion } from "motion/react";
import { Globe, RefreshCw } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef } from "react";
import { spring } from "../design/springs";
import { SIZES, useFontStore } from "../state/fontStore";
import { nerdFontName, useNerdPreview } from "../lib/cardPreview";
import { previewText } from "../lib/familyState";
import { useT } from "../lib/i18n";
import type { NerdFamily } from "../lib/ipc";
import { ago } from "../lib/ago";
import { coverHue } from "../lib/coverGrid";
import { onlineLayout } from "../lib/onlineLayout";
import { NERD_DEFAULT_VARIANTS } from "./OnlineDetail";
import { OnlineInstall } from "./OnlineInstall";
import { OnlineScroller } from "./OnlineScroller";


function compact(s: string): string {
  return s.toLowerCase().replace(/\s+/g, "");
}

function openOnKey(e: React.KeyboardEvent, open: () => void) {
  if (e.target !== e.currentTarget) return;
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    open();
  }
}

export function NerdBrowser() {
  const t = useT();
  const families = useFontStore((s) => s.nerdFamilies);
  const fetchedAt = useFontStore((s) => s.nerdFetchedAt);
  const release = useFontStore((s) => s.nerdRelease);
  const loading = useFontStore((s) => s.nerdLoading);
  const error = useFontStore((s) => s.nerdError);
  const downloading = useFontStore((s) => s.onlineDownloading);
  const installed = useFontStore((s) => s.fonts);
  const load = useFontStore((s) => s.loadNerdCatalogue);
  const openFamily = useFontStore((s) => s.openNerdFamily);
  const install = useFontStore((s) => s.installNerdFamily);

  // The top bar search box is the one search field of the Online section.
  const query = useDeferredValue(useFontStore((s) => s.search));
  const layout = useFontStore((s) => onlineLayout(s.viewMode));
  const sampleText = useFontStore((s) => s.sampleText);
  const previewUppercase = useFontStore((s) => s.previewUppercase);
  const sizeIndex = useFontStore((s) => s.sizeIndex);
  const size = SIZES[sizeIndex];
  const rowSample = Math.min(size, 28);
  const sampleFor = (f: NerdFamily) => previewText(sampleText, f.original, previewUppercase);

  useEffect(() => {
    if (families === null && !loading && !error) void load(false);
  }, [families, loading, error, load]);

  const installedNames = useMemo(() => installed.map((f) => compact(f.family)), [installed]);

  const visible = useMemo(() => {
    if (!families) return [];
    const q = compact(query);
    if (!q) return families;
    return families.filter(
      (f) => compact(f.family).includes(q) || compact(f.original).includes(q) || compact(f.id).includes(q),
    );
  }, [families, query]);

  const isInstalled = (f: NerdFamily) => {
    const prefix = compact(f.patchedName);
    return installedNames.some((n) => n.startsWith(prefix) && n.includes("nerdfont"));
  };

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

  if (!families) {
    return (
      <motion.div className="empty-state" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={spring}>
        <span className="empty-tile"><Globe size={26} strokeWidth={1.5} /></span>
        <h2>{t("online.loadingTitle")}</h2>
        <p>{t("nerd.loadingBody")}</p>
      </motion.div>
    );
  }

  return (
    <div className="online-view">
      <div className="online-meta">
        <span className="tabular">{t("online.showing", { shown: visible.length, total: families.length })}</span>
        {release && <span>· {t("nerd.release", { release })}</span>}
        {fetchedAt && <span>· {ago(fetchedAt, t)}</span>}
        <button className="online-refresh" onClick={() => void load(true)} disabled={loading} aria-label={t("online.refresh")}>
          <RefreshCw size={13} strokeWidth={1.5} className={loading ? "spin" : undefined} /> {t("online.refresh")}
        </button>
        <span className="online-hosts detail-mono">{t("nerd.hostsLine")}</span>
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
          cardEstimate={140 + size * 1.5}
          listClass="online-cols online-cols-nerd"
          listRowHeight={Math.max(44, Math.round(rowSample * 1.35) + 18)}
          listHeader={
            <>
              <span>{t("list.family")}</span>
              <span>{t("top.sampleAria")}</span>
              <span />
              <span>{t("detail.license")}</span>
              <span />
            </>
          }
          renderCard={(f) => (
            <NerdCard
              f={f}
              installed={isInstalled(f)}
              text={sampleFor(f)}
              size={size}
              onOpen={() => void openFamily(f.id)}
            />
          )}
          renderRow={(f) => (
            <NerdRow
              f={f}
              installed={isInstalled(f)}
              text={sampleFor(f)}
              size={rowSample}
              busy={downloading === `nerd:${f.id}`}
              locked={!!downloading}
              onOpen={() => void openFamily(f.id)}
              onInstall={() => void install(f.id, NERD_DEFAULT_VARIANTS)}
            />
          )}
          renderTile={(f) => (
            <NerdTile
              f={f}
              installed={isInstalled(f)}
              text={sampleFor(f)}
              size={size}
              onOpen={() => void openFamily(f.id)}
            />
          )}
        />
      )}
    </div>
  );
}

interface NerdItemProps {
  f: NerdFamily;
  installed: boolean;
  text: string;
  size: number;
  onOpen: () => void;
}

// The sample in the family's own font (its unpatched file), fetched when the
// item scrolls into view.
function NerdSample({ preview, f, text, size }: { preview: string; f: NerdFamily; text: string; size: number }) {
  const t = useT();
  if (preview === "loaded") {
    return <span style={{ fontFamily: `"${nerdFontName(f.id)}"`, fontSize: size }}>{text}</span>;
  }
  if (preview === "pending") return <span className="skeleton preview-skeleton" style={{ height: size, width: "60%" }} />;
  return <span className="online-card-none">{t("online.openForPreview")}</span>;
}

function NerdCard({ f, installed, text, size, onOpen }: NerdItemProps) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  const preview = useNerdPreview(f.id, ref);
  return (
    <motion.article
      ref={ref}
      className="family-card"
      tabIndex={0}
      role="button"
      aria-label={f.family}
      onClick={onOpen}
      onKeyDown={(e) => openOnKey(e, onOpen)}
      whileHover={{ y: -1 }}
      transition={spring}
    >
      <header className="card-head">
        <span className="card-name">{f.family}</span>
        <span className="card-count">{f.original}</span>
        <span className="card-spacer" />
        <span className="card-count">{f.licenseShort}</span>
        {installed && <span className="badge online-badge-have">{t("online.inLibrary")}</span>}
      </header>
      <div className="card-preview-wrap">
        <div className="card-preview" style={{ minHeight: size * 1.35 }}>
          {preview === "loaded" ? (
            <p className="preview-text" style={{ fontFamily: `"${nerdFontName(f.id)}"`, fontSize: size }}>
              {text}
            </p>
          ) : preview === "pending" ? (
            <span className="skeleton preview-skeleton" style={{ height: size * 1.1 }} />
          ) : (
            <p className="preview-text preview-failed">{t("online.openForPreview")}</p>
          )}
        </div>
      </div>
      {f.description && <p className="nerd-desc">{f.description}</p>}
    </motion.article>
  );
}

function NerdRow({
  f,
  installed,
  text,
  size,
  busy,
  locked,
  onOpen,
  onInstall,
}: NerdItemProps & { busy: boolean; locked: boolean; onInstall: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const preview = useNerdPreview(f.id, ref);
  return (
    <div
      ref={ref}
      className="list-row online-cols online-cols-nerd"
      role="button"
      tabIndex={0}
      aria-label={f.family}
      style={{ width: "100%", height: "100%" }}
      onClick={onOpen}
      onKeyDown={(e) => openOnKey(e, onOpen)}
    >
      <span className="row-name">{f.family}</span>
      <span className="col-sample" aria-hidden="true">
        <NerdSample preview={preview} f={f} text={text} size={size} />
      </span>
      <span className="col-text">{f.original}</span>
      <span className="col-text">{f.licenseShort}</span>
      <span className="col-status">
        <OnlineInstall installed={installed} busy={busy} locked={locked} onInstall={onInstall} />
      </span>
    </div>
  );
}

function NerdTile({ f, installed, text, size, onOpen }: NerdItemProps) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  const preview = useNerdPreview(f.id, ref);
  return (
    <article
      ref={ref}
      className="cover-card"
      tabIndex={0}
      role="button"
      aria-label={f.family}
      onClick={onOpen}
      onKeyDown={(e) => openOnKey(e, onOpen)}
    >
      <div className="cover-art" style={{ ["--cover-hue" as string]: coverHue(f.family) }}>
        {preview === "loaded" ? (
          <span className="cover-specimen" style={{ fontFamily: `"${nerdFontName(f.id)}"`, fontSize: Math.min(size, 44) }}>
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
          <span className="cover-meta">{f.original}</span>
        </div>
        {installed && <span className="badge online-badge-have">{t("online.inLibrary")}</span>}
      </footer>
    </article>
  );
}
