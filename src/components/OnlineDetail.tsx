import { AnimatePresence, motion } from "motion/react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { Download, ExternalLink, GitBranch, Globe, Library, RefreshCw, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { panelExit, springSoft } from "../design/springs";
import { usePathFontCss } from "../lib/fontLoader";
import { useT } from "../lib/i18n";
import { onlineCatKey } from "../lib/onlineFilters";
import { isGoogleInstalled, isNerdInstalled, googleInstalledNames, nerdInstalledNames } from "../lib/onlineInstalled";
import { familySlug, githubFolderUrl, googleFontsUrl } from "../lib/onlineLinks";
import { previewText } from "../lib/familyState";
import { PANEL_MAX_RATIO } from "../lib/sidebarLayout";
import { ipc, type NerdVariant, type OnlineFamilyDetail, type VariationAxis } from "../lib/ipc";
import { AxisSliders } from "./AxisSliders";
import { defaultFile, onlineStyles, startStyle, type OnlineStyle } from "../lib/onlineWeights";
import { styleFontName, useStyleFont } from "../lib/cardPreview";
import { useInkPadding } from "../lib/inkFit";
import { InkLine } from "./InkLine";
import { useFontStore, type SpecimenScheme } from "../state/fontStore";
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

const SPECIMEN_STRIP = "ABCDEFGHIJKLM abcdefghijklm 0123456789 ?!&";
const WATERFALL = [14, 20, 28, 40, 56];

const SCHEMES: SpecimenScheme[] = ["dark", "light", "both"];

// Picks how the waterfall is shown. The choice is saved, so it stays the way
// you left it the next time a panel opens.
function SchemeToggle() {
  const t = useT();
  const scheme = useFontStore((s) => s.specimenScheme);
  const setScheme = useFontStore((s) => s.setSpecimenScheme);
  const label = (v: SpecimenScheme) =>
    v === "dark" ? t("theme.dark") : v === "light" ? t("theme.light") : t("specimen.both");
  return (
    <div className="scheme-toggle" role="group" aria-label={t("specimen.background")}>
      {SCHEMES.map((v) => (
        <button key={v} className="scheme-btn" aria-pressed={scheme === v} onClick={() => setScheme(v)}>
          <span className={`scheme-dot scheme-dot-${v}`} aria-hidden="true" />
          {label(v)}
        </button>
      ))}
    </div>
  );
}

// The sample at 14 to 56 px; `light` draws it as black text on white paper.
function Waterfall({
  family: loaded,
  text,
  light,
  variation,
}: {
  family: string | null;
  text: string;
  light?: boolean;
  variation?: string;
}) {
  const family = loaded ?? undefined;
  return (
    <section className={light ? "detail-waterfall is-light" : "detail-waterfall"}>
      {WATERFALL.map((px) => (
        <InkLine
          key={px}
          className="waterfall-line"
          fontFamily={loaded}
          text={text}
          size={px}
          lineHeight={1.15}
          italic={false}
          style={{ fontFamily: family, fontSize: px, fontVariationSettings: variation }}
        >
          <span className="waterfall-px tabular">{px}</span>
          {text}
        </InkLine>
      ))}
    </section>
  );
}

// The big "Aa", the sample strip and the size waterfall, as in the library's
// detail panel. `family` is the loaded preview font, null while it loads.
function FontSpecimen({
  family: loaded,
  text,
  label,
  sub,
  variation,
  after,
}: {
  family: string | null;
  text: string;
  label: string;
  sub: string;
  /** `font-variation-settings` for a variable font. */
  variation?: string;
  /** Shown after the scale (the axis sliders). */
  after?: ReactNode;
}) {
  const t = useT();
  const scheme = useFontStore((s) => s.specimenScheme);
  const heroInk = useInkPadding(loaded, "Aa", 56, 1, false);
  const stripInk = useInkPadding(loaded, SPECIMEN_STRIP, 13, 1.3, false);
  const family = loaded ?? undefined;
  return (
    <>
      <section className="detail-specimen" aria-live="polite">
        <span className="specimen-glyphs" style={{ ...heroInk, fontFamily: family, fontVariationSettings: variation }}>
          Aa
        </span>
        <span className="specimen-meta">
          <span className="specimen-style">{label}</span>
          <span className="specimen-sub tabular">{sub}</span>
        </span>
        <span
          className="specimen-strip"
          aria-hidden="true"
          style={{ ...stripInk, paddingTop: 10 + Number(stripInk?.paddingTop ?? 0), fontFamily: family, fontVariationSettings: variation }}
        >
          {SPECIMEN_STRIP}
        </span>
      </section>

      {!loaded && <div className="online-preview-pending">{t("online.previewLoading")}</div>}

      <SchemeToggle />

      {(scheme === "dark" || scheme === "both") && <Waterfall family={loaded} text={text} variation={variation} />}
      {(scheme === "light" || scheme === "both") && <Waterfall family={loaded} text={text} variation={variation} light />}
      {after}
    </>
  );
}

// A row of the Styles list, as in the library's panel: the style name drawn in
// its own font, a highlighted bar on the one shown above.
function OnlineStyleRow({ id, row, selected, onSelect }: { id: string; row: OnlineStyle; selected: boolean; onSelect: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const loaded = useStyleFont(id, row.file.filename, ref) === "loaded";
  const ext = row.file.filename.split(".").pop()?.toUpperCase() ?? "";
  return (
    <div
      ref={ref}
      role="button"
      tabIndex={0}
      className={`style-row ${selected ? "style-selected" : ""}`}
      aria-pressed={selected}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        onSelect();
      }}
    >
      <span
        className="style-name"
        style={{
          fontFamily: loaded ? `"${styleFontName(id, row.file.filename)}"` : undefined,
        }}
      >
        {row.label}
      </span>
      <span className="style-fmt" title={row.file.filename}>
        {ext}
      </span>
    </div>
  );
}

function GoogleDetail() {
  const t = useT();
  const detail = useFontStore((s) => s.onlineDetail);
  const loading = useFontStore((s) => s.onlineDetailLoading);
  const closeFamily = useFontStore((s) => s.closeOnlineFamily);

  if (loading || !detail) {
    return (
      <div className="detail-inner">
        <PanelHead title={t("online.loadingTitle")} onClose={closeFamily} closeDisabled={false} />
        <div className="online-detail-loading">{t("online.loadingDetail")}</div>
      </div>
    );
  }
  return <GoogleDetailBody key={detail.id} detail={detail} />;
}

function GoogleDetailBody({ detail }: { detail: OnlineFamilyDetail }) {
  const t = useT();
  const entry = useFontStore((s) => s.onlineFamilies?.find((f) => f.id === detail.id) ?? null);
  const downloading = useFontStore((s) => s.onlineDownloading);
  const progress = useFontStore((s) => s.onlineProgress);
  const defaultPath = useFontStore((s) => s.onlinePreviewPath);
  const sampleText = useFontStore((s) => s.sampleText);
  const previewUppercase = useFontStore((s) => s.previewUppercase);
  const closeFamily = useFontStore((s) => s.closeOnlineFamily);
  const install = useFontStore((s) => s.installOnlineFamily);
  const fonts = useFontStore((s) => s.fonts);
  const installed = useMemo(() => isGoogleInstalled(googleInstalledNames(fonts), detail.family), [fonts, detail.family]);

  // The Styles list has a row per file. A variable family has few files and
  // gets axis sliders, read from the font itself, as in the library.
  const styles = useMemo(() => onlineStyles(detail.files), [detail.files]);
  const [styleKey, setStyleKey] = useState<string | null>(() => startStyle(styles)?.key ?? null);
  const style = styles.find((r) => r.key === styleKey) ?? startStyle(styles);
  const file = style?.file ?? defaultFile(detail.files);
  const isDefault = !file || file.filename === defaultFile(detail.files)?.filename;
  const [fetched, setFetched] = useState<{ filename: string; path: string } | null>(null);
  useEffect(() => {
    if (!file || isDefault) return;
    let stale = false;
    ipc
      .onlinePreview(detail.id, file.filename)
      .then((path) => {
        if (!stale) setFetched({ filename: file.filename, path });
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [detail.id, file?.filename, isDefault]);
  const previewPath = isDefault ? defaultPath : fetched?.filename === file?.filename ? fetched.path : null;
  const previewFamily = usePathFontCss(`${detail.id}:${file?.filename ?? ""}`, previewPath);
  const [axes, setAxes] = useState<VariationAxis[]>([]);
  const [axisValues, setAxisValues] = useState<Record<string, number>>({});
  useEffect(() => {
    setAxes([]);
    setAxisValues({});
    if (!previewPath) return;
    let stale = false;
    ipc
      .getAxes(previewPath, 0)
      .then((list) => {
        if (!stale) setAxes(list);
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [previewPath]);
  const variation =
    axes.length > 0 && Object.keys(axisValues).length > 0
      ? axes.map((a) => `"${a.tag}" ${axisValues[a.tag] ?? a.default}`).join(", ")
      : undefined;
  const text = previewText(sampleText, detail.family, previewUppercase);
  const styleCount = entry?.styles.length ?? detail.files.length;

  return (
    <div className="detail-inner online-panel">
      <PanelHead title={detail.family} onClose={closeFamily} closeDisabled={!!downloading} />

      <FontSpecimen
        family={previewFamily}
        text={text}
        label={t(onlineCatKey(detail.category))}
        sub={t("detail.stylesCount", { count: styleCount })}
        variation={variation}
        after={
          axes.length > 0 && (
            <section>
              <div className="detail-heading">{t("detail.variableAxes")}</div>
              <AxisSliders
                axes={axes}
                values={axisValues}
                onChange={(tag, v) => setAxisValues((prev) => ({ ...prev, [tag]: v }))}
                onReset={() => setAxisValues({})}
              />
            </section>
          )
        }
      />

      <section className="detail-meta">
        <dl>
          {detail.designer && (
            <>
              <dt>{t("online.designer")}</dt>
              <dd>{detail.designer}</dd>
            </>
          )}
          <dt>{t("detail.class")}</dt>
          <dd>{t(onlineCatKey(detail.category))}</dd>
          <dt>{t("detail.styles")}</dt>
          <dd className="tabular">{styleCount}</dd>
          {entry && entry.weights.length > 0 && (
            <>
              <dt>{t("online.weights")}</dt>
              <dd className="tabular">{entry.weights.join(", ")}</dd>
            </>
          )}
          {axes.length > 0 && (
            <>
              <dt>{t("detail.axes")}</dt>
              <dd>{axes.map((a) => `${a.tag} ${a.min}–${a.max}`).join(", ")}</dd>
            </>
          )}
          {entry && entry.subsets.length > 0 && (
            <>
              <dt>{t("detail.scripts")}</dt>
              <dd>{entry.subsets.join(", ")}</dd>
            </>
          )}
          {entry?.lastModified && (
            <>
              <dt>{t("online.lastModified")}</dt>
              <dd className="tabular">{entry.lastModified}</dd>
            </>
          )}
        </dl>
      </section>

      <section className="online-links" aria-label={t("online.links")}>
        <button className="online-link-btn" onClick={() => void openUrl(googleFontsUrl(detail.family))}>
          <Globe size={14} strokeWidth={1.5} />
          <span>{t("online.openInGoogleFonts")}</span>
          <ExternalLink size={11} strokeWidth={1.5} />
        </button>
        <button
          className="online-link-btn"
          onClick={() => void openUrl(githubFolderUrl(detail.sourceDir, detail.id))}
        >
          <GitBranch size={14} strokeWidth={1.5} />
          <span>{t("online.sourceOnGithub")}</span>
          <ExternalLink size={11} strokeWidth={1.5} />
        </button>
      </section>

      <section className="online-licence">
        <div className="online-licence-row">
          <span className="online-licence-name">{detail.licenseName}</span>
          <button className="online-link" onClick={() => void openUrl(detail.licenseUrl)}>
            {t("online.licenseText")} <ExternalLink size={11} strokeWidth={1.5} />
          </button>
        </div>
        {detail.reservedFontName && (
          <div className="online-licence-rfn">{t("online.reservedFontName", { name: detail.reservedFontName })}</div>
        )}
        <div className="online-licence-copy detail-mono">{detail.copyright}</div>
      </section>

      {(styles.length > 1 || axes.length === 0) && (
        <section>
          <div className="detail-heading">{t("detail.styles")}</div>
          <div className="style-list">
            {styles.map((r) => (
              <OnlineStyleRow
                key={r.key}
                id={detail.id}
                row={r}
                selected={r.key === style?.key}
                onSelect={() => setStyleKey(r.key)}
              />
            ))}
          </div>
        </section>
      )}

      <div className="online-detail-foot">
        <span className="online-source detail-mono">
          {t("online.sourceLine", { dir: detail.sourceDir, id: familySlug(detail.id) })}
        </span>
        <button className="online-download" onClick={() => void install(detail.id)} disabled={!!downloading || installed}>
          {installed ? (
            <>
              <Library size={14} strokeWidth={1.5} /> {t("online.inLibrary")}
            </>
          ) : downloading === detail.id ? (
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
  const closeFamily = useFontStore((s) => s.closeNerdFamily);
  const install = useFontStore((s) => s.installNerdFamily);
  const previewFamily = usePathFontCss(detail ? `nerd-${detail.id}` : null, previewPath);
  const [variants, setVariants] = useState<NerdVariant[]>(NERD_DEFAULT_VARIANTS);
  const fonts = useFontStore((s) => s.fonts);
  const installed = useMemo(
    () => (detail ? isNerdInstalled(nerdInstalledNames(fonts), detail.patchedName) : false),
    [fonts, detail],
  );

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

      <FontSpecimen
        family={previewFamily}
        text={previewText(sampleText, detail.original, previewUppercase)}
        label={detail.original}
        sub={detail.version}
      />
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
          disabled={!!downloading || variants.length === 0 || installed}
          title={variants.length === 0 ? t("nerd.pickVariant") : undefined}
        >
          {installed ? (
            <>
              <Library size={14} strokeWidth={1.5} /> {t("online.inLibrary")}
            </>
          ) : busy ? (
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
