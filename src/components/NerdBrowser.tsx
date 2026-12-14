import { motion } from "motion/react";
import { Globe, RefreshCw } from "lucide-react";
import { useDeferredValue, useEffect, useMemo } from "react";
import { spring } from "../design/springs";
import { useFontStore } from "../state/fontStore";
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
          cardEstimate={150}
          listClass="online-cols online-cols-nerd"
          listRowHeight={44}
          listHeader={
            <>
              <span>{t("list.family")}</span>
              <span />
              <span>{t("detail.license")}</span>
              <span />
            </>
          }
          renderCard={(f) => (
            <motion.article
              className="family-card"
              tabIndex={0}
              role="button"
              aria-label={f.family}
              onClick={() => void openFamily(f.id)}
              onKeyDown={(e) => openOnKey(e, () => void openFamily(f.id))}
              whileHover={{ y: -1 }}
              transition={spring}
            >
              <header className="card-head">
                <span className="card-name">{f.family}</span>
                <span className="card-count">{f.original}</span>
                <span className="card-spacer" />
                <span className="card-count">{f.licenseShort}</span>
                {isInstalled(f) && <span className="badge online-badge-have">{t("online.inLibrary")}</span>}
              </header>
              {f.description && <p className="nerd-desc">{f.description}</p>}
            </motion.article>
          )}
          renderRow={(f) => (
            <div
              className="list-row online-cols online-cols-nerd"
              role="button"
              tabIndex={0}
              aria-label={f.family}
              style={{ width: "100%", height: "100%" }}
              onClick={() => void openFamily(f.id)}
              onKeyDown={(e) => openOnKey(e, () => void openFamily(f.id))}
            >
              <span className="row-name">{f.family}</span>
              <span className="col-text">{f.original}</span>
              <span className="col-text">{f.licenseShort}</span>
              <span className="col-status">
                <OnlineInstall
                  installed={isInstalled(f)}
                  busy={downloading === `nerd:${f.id}`}
                  locked={!!downloading}
                  onInstall={() => void install(f.id, NERD_DEFAULT_VARIANTS)}
                />
              </span>
            </div>
          )}
          renderTile={(f) => (
            <article
              className="cover-card"
              tabIndex={0}
              role="button"
              aria-label={f.family}
              onClick={() => void openFamily(f.id)}
              onKeyDown={(e) => openOnKey(e, () => void openFamily(f.id))}
            >
              <div className="cover-art" style={{ ["--cover-hue" as string]: coverHue(f.family) }}>
                <span className="cover-specimen nerd-tile-desc">{f.description || f.original}</span>
              </div>
              <footer className="cover-foot">
                <div className="cover-titles">
                  <span className="card-name">{f.family}</span>
                  <span className="cover-meta">{f.original}</span>
                </div>
                {isInstalled(f) && <span className="badge online-badge-have">{t("online.inLibrary")}</span>}
              </footer>
            </article>
          )}
        />
      )}
    </div>
  );
}
