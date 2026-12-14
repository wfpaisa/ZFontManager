import { convertFileSrc } from "@tauri-apps/api/core";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useEffect, useRef } from "react";
import { useFontCss } from "../lib/fontLoader";
import { previewText } from "../lib/familyState";
import { PillToggle } from "../design/primitives/PillToggle";
import { formatBytes } from "../lib/fontLoader";
import { SIZES, useFontStore, type Family } from "../state/fontStore";
import { FormatBadge } from "./FamilyCard";
import { SelectAllBox, SelectBox } from "./SelectBox";
import { buildFamilyMenu } from "../lib/menus";
import { openContextMenu } from "../design/primitives/ContextMenu";
import { useT } from "../lib/i18n";

// The family's sample in its own regular face (or the first one it has).
function ListSample({ family, text, size }: { family: Family; text: string; size: number }) {
  const lead = family.faces.find((f) => f.style === "Regular") ?? family.faces[0];
  const { fontFamily, failed } = useFontCss(lead);
  if (fontFamily) {
    return (
      <span
        style={{ fontFamily, fontSize: size, fontStyle: lead.italic ? "italic" : "normal" }}
      >
        {text}
      </span>
    );
  }
  if (failed) return null;
  return <span className="skeleton preview-skeleton" style={{ height: size, width: "60%" }} />;
}

export function FontList({ families }: { families: Family[] }) {
  const t = useT();
  const parentRef = useRef<HTMLDivElement>(null);
  const setFamilyActive = useFontStore((s) => s.setFamilyActive);
  const selectWith = useFontStore((s) => s.selectWith);
  const selection = useFontStore((s) => s.selection);
  const sampleText = useFontStore((s) => s.sampleText);
  const previewUppercase = useFontStore((s) => s.previewUppercase);
  const sizeIndex = useFontStore((s) => s.sizeIndex);
  // The sample follows the size slider, up to a size a row can hold.
  const sample = Math.min(SIZES[sizeIndex], 28);
  const rowHeight = Math.max(44, Math.round(sample * 1.35) + 18);

  const virtualizer = useVirtualizer({
    count: families.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    overscan: 20,
    getItemKey: (i) => families[i].name,
  });
  useEffect(() => {
    virtualizer.measure();
  }, [rowHeight]);

  const selectedFamily = useFontStore((s) => s.selectedFamily);
  const covers = useFontStore((s) => s.covers);
  useEffect(() => {
    if (!selectedFamily) return;
    const idx = families.findIndex((f) => f.name === selectedFamily);
    if (idx >= 0) virtualizer.scrollToIndex(idx, { align: "auto" });
  }, [selectedFamily]);

  return (
    <div className="list-wrap">
      <div className="list-header">
        <span className="col-select">
          <SelectAllBox names={families.map((f) => f.name)} />
        </span>
        <span>{t("list.family")}</span>
        <span>{t("top.sampleAria")}</span>
        <span className="col-styles">{t("list.styles")}</span>
        <span className="col-format">{t("list.format")}</span>
        <span className="col-size">{t("list.size")}</span>
        <span className="col-status">{t("list.active")}</span>
      </div>
      <div ref={parentRef} className="list-scroll">
        <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
          {virtualizer.getVirtualItems().map((item) => {
            const fam = families[item.index];
            return (
              <button
                key={item.key}
                data-family={fam.name}
                className={`list-row ${
                  selection.includes(fam.name) ? "row-selected" : ""
                }`}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: rowHeight,
                  transform: `translateY(${item.start}px)`,
                }}
                onClick={(e) => {
                  const st = useFontStore.getState();

                  if (st.comparePicking) {
                    st.togglePick(fam.name);
                    return;
                  }
                  const mode =
                    e.ctrlKey || e.metaKey ? "toggle" : e.shiftKey ? "range" : "single";
                  selectWith(fam.name, mode, st.visibleOrder);
                }}
                onContextMenu={(e) => openContextMenu(e, buildFamilyMenu(fam))}
              >
                <span className="col-select">
                  <SelectBox family={fam.name} />
                </span>
                <span className="row-name">
                  {covers[fam.name] && (
                    <img
                      className="row-cover-thumb"
                      src={convertFileSrc(covers[fam.name])}
                      alt=""
                      draggable={false}
                      loading="lazy"
                      onError={(e) => (e.currentTarget.style.display = "none")}
                    />
                  )}
                  {fam.name}
                </span>
                <span className="col-sample" aria-hidden="true">
                  <ListSample family={fam} text={previewText(sampleText, fam.name, previewUppercase)} size={sample} />
                </span>
                <span className="col-styles tabular">{fam.styleCount}</span>
                <span className="col-format">
                  <FormatBadge formats={fam.formats} isVariable={fam.isVariable} max={2} />
                </span>
                <span className="col-size tabular">{formatBytes(fam.totalSize)}</span>
                <span className="col-status">
                  <PillToggle
                    on={fam.active}
                    mixed={fam.partial}
                    disabled={!fam.deactivatable}
                    onChange={(on) => void setFamilyActive(fam.name, on)}
                    label={t(fam.active ? "card.deactivate" : "card.activate", { name: fam.name })}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
