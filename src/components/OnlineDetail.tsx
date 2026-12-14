import { AnimatePresence, motion } from "motion/react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { Download, ExternalLink, RefreshCw, X } from "lucide-react";
import { useEffect, useState } from "react";
import { panelExit, springSoft } from "../design/springs";
import { usePathFontCss } from "../lib/fontLoader";
import { useT } from "../lib/i18n";
import { onlineCatKey } from "../lib/onlineFilters";
import { previewText } from "../lib/familyState";
import { PANEL_MAX_RATIO } from "../lib/sidebarLayout";
import type { NerdVariant } from "../lib/ipc";
import { SIZES, useFontStore } from "../state/fontStore";
import { PanelResizer } from "./PanelResizer";

export const NERD_VARIANTS: NerdVariant[] = ["standard", "mono", "propo"];
// What the panel has ticked when it opens; the quick install in the list uses it too.
export const NERD_DEFAULT_VARIANTS: NerdVariant[] = ["standard", "mono"];
const NERD_REPO = "https://github.com/ryanoasis/nerd-fonts";

function mb(bytes: number): string {
  return (bytes / 1048576).toFixed(1);
}

// The right-hand panel of the Online section: details of the family picked in
// the Google Fonts or Nerd Fonts catalogue, in the same slot as the library's
// detail panel.
export function OnlineDetailPanel() {
  const panelWidth = useFontStore((s) => s.panelWidth);
  const inOnline = useFontStore((s) => s.nav.kind === "online" && s.settings.onlineFontsEnabled);
  const source = useFontStore((s) => s.onlineSource);
  const googleOpen = useFontStore((s) => s.onlineDetail !== null || s.onlineDetailLoading);
  const nerdOpen = useFontStore((s) => s.nerdDetail !== null);
  const open = inOnline && (source === "nerd" ? nerdOpen : googleOpen);

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          className="detail glass-e3"
          style={{ width: panelWidth, maxWidth: `${PANEL_MAX_RATIO * 100}vw` }}
          initial={{ x: panelWidth, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: panelWidth, opacity: 0, transition: panelExit }}
          transition={springSoft}
        >
          <PanelResizer />
          {source === "nerd" ? <NerdDetail /> : <GoogleDetail />}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function PanelHead({ title, onClose, closeDisabled }: { title: string; onClose: () => void; closeDisabled: boolean }) {
  const t = useT();
  return (
    <header className="detail-head">
      <h2 className="detail-title">{title}</h2>
      <button className="detail-close" aria-label={t("detail.close")} onClick={onClose} disabled={closeDisabled}>
        <X size={15} strokeWidth={1.5} />
      </button>
    </header>
  );
}

function GoogleDetail() {
  const t = useT();
  const detail = useFontStore((s) => s.onlineDetail);
  const loading = useFontStore((s) => s.onlineDetailLoading);
  const downloading = useFontStore((s) => s.onlineDownloading);
  const progress = useFontStore((s) => s.onlineProgress);
  const previewPath = useFontStore((s) => s.onlinePreviewPath);
  const sampleText = useFontStore((s) => s.sampleText);
  const previewUppercase = useFontStore((s) => s.previewUppercase);
  const sizeIndex = useFontStore((s) => s.sizeIndex);
  const closeFamily = useFontStore((s) => s.closeOnlineFamily);
  const install = useFontStore((s) => s.installOnlineFamily);
  const previewFamily = usePathFontCss(detail ? detail.id : null, previewPath);

  if (loading || !detail) {
    return (
      <div className="detail-inner">
        <PanelHead title={t("online.loadingTitle")} onClose={closeFamily} closeDisabled={false} />
        <div className="online-detail-loading">{t("online.loadingDetail")}</div>
      </div>
    );
  }

  return (
    <div className="detail-inner online-panel">
      <PanelHead title={detail.family} onClose={closeFamily} closeDisabled={!!downloading} />
      <div className="online-detail-sub">
        {detail.designer && <span>{t("online.by", { name: detail.designer })}</span>}
        <span>· {t(onlineCatKey(detail.category))}</span>
        <span>· {t("online.fileCount", { count: detail.files.length })}</span>
      </div>

      <div className="online-preview" aria-live="polite">
        {previewFamily ? (
          <p className="online-preview-text" style={{ fontFamily: `"${previewFamily}"`, fontSize: SIZES[sizeIndex] }}>
            {previewText(sampleText, detail.family, previewUppercase)}
          </p>
        ) : (
          <p className="online-preview-text online-preview-pending">{t("online.previewLoading")}</p>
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
          <div className="online-licence-rfn">{t("online.reservedFontName", { name: detail.reservedFontName })}</div>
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
        <button className="online-download" onClick={() => void install(detail.id)} disabled={!!downloading}>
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
    </div>
  );
}

function NerdDetail() {
  const t = useT();
  const detail = useFontStore((s) => s.nerdDetail);
  const release = useFontStore((s) => s.nerdRelease);
  const previewPath = useFontStore((s) => s.nerdPreviewPath);
  const downloading = useFontStore((s) => s.onlineDownloading);
  const progress = useFontStore((s) => s.onlineProgress);
  const sampleText = useFontStore((s) => s.sampleText);
  const previewUppercase = useFontStore((s) => s.previewUppercase);
  const sizeIndex = useFontStore((s) => s.sizeIndex);
  const closeFamily = useFontStore((s) => s.closeNerdFamily);
  const install = useFontStore((s) => s.installNerdFamily);
  const previewFamily = usePathFontCss(detail ? `nerd-${detail.id}` : null, previewPath);
  const [variants, setVariants] = useState<NerdVariant[]>(NERD_DEFAULT_VARIANTS);

  useEffect(() => setVariants(NERD_DEFAULT_VARIANTS), [detail?.id]);

  if (!detail) return null;

  const busy = downloading === `nerd:${detail.id}`;
  const toggleVariant = (v: NerdVariant) =>
    setVariants((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : NERD_VARIANTS.filter((x) => x === v || cur.includes(x))));

  return (
    <div className="detail-inner online-panel">
      <PanelHead title={detail.family} onClose={closeFamily} closeDisabled={busy} />
      <div className="online-detail-sub">
        <span>{t("nerd.patchedFrom", { name: detail.original, version: detail.version })}</span>
      </div>

      <div className="online-preview" aria-live="polite">
        {previewFamily ? (
          <p className="online-preview-text" style={{ fontFamily: `"${previewFamily}"`, fontSize: SIZES[sizeIndex] }}>
            {previewText(sampleText, detail.original, previewUppercase)}
          </p>
        ) : (
          <p className="online-preview-text online-preview-pending">{t("online.previewLoading")}</p>
        )}
      </div>
      <p className="nerd-note">{t("nerd.previewNote", { name: detail.original })}</p>

      <div className="nerd-variants" role="group" aria-label={t("nerd.variants")}>
        {NERD_VARIANTS.map((v) => (
          <label key={v} className="nerd-variant">
            <input type="checkbox" checked={variants.includes(v)} onChange={() => toggleVariant(v)} disabled={busy} />
            <span>{t(`nerd.variant.${v}`, { name: detail.patchedName })}</span>
            <span className="nerd-variant-sub">{t(`nerd.variant.${v}Sub`)}</span>
          </label>
        ))}
      </div>

      <div className="online-licence">
        <div className="online-licence-row">
          <span className="online-licence-name">{detail.licenseName}</span>
          <button
            className="online-link"
            onClick={() => void openUrl(`${NERD_REPO}/tree/${release ?? "master"}/patched-fonts/${detail.id}`)}
          >
            {t("nerd.licenceFiles")} <ExternalLink size={11} strokeWidth={1.5} />
          </button>
        </div>
        {detail.reservedName && detail.original !== detail.patchedName && (
          <div className="online-licence-rfn">
            {t("nerd.rfn", { original: detail.original, patched: detail.patchedName })}
          </div>
        )}
        {detail.description && <div className="online-licence-copy">{detail.description}</div>}
      </div>

      <div className="online-detail-foot">
        <span className="online-source detail-mono">
          {t("nerd.sourceLine", { release: release ?? "", file: `${detail.id}.tar.xz` })}
        </span>
        <button
          className="online-download"
          onClick={() => void install(detail.id, variants)}
          disabled={!!downloading || variants.length === 0}
          title={variants.length === 0 ? t("nerd.pickVariant") : undefined}
        >
          {busy ? (
            <>
              <RefreshCw size={14} strokeWidth={1.5} className="spin" />
              {progress && progress.bytes && progress.total > 0 && progress.done >= progress.total
                ? t("nerd.unpacking")
                : progress && progress.bytes && progress.total > 0
                  ? t("nerd.downloadingMb", { done: mb(progress.done), total: mb(progress.total) })
                  : t("online.downloading")}
            </>
          ) : (
            <>
              <Download size={14} strokeWidth={1.5} /> {t("online.addToLibrary")}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
