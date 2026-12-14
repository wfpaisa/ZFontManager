import { GripVertical } from "lucide-react";
import { useCallback, useRef } from "react";
import { useT } from "../lib/i18n";
import { PANEL_DEFAULT_WIDTH } from "../lib/sidebarLayout";
import { useFontStore } from "../state/fontStore";

// The drag handle on the left edge of the right-hand panels. Drag to resize,
// double-click to go back to the default width. The width is shared, so the
// library's detail panel and the Online one always agree.
export function PanelResizer() {
  const t = useT();
  const setPanelWidth = useFontStore((s) => s.setPanelWidth);
  const dragging = useRef(false);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      dragging.current = true;
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      const onMove = (ev: PointerEvent) => {
        if (dragging.current) setPanelWidth(window.innerWidth - ev.clientX);
      };
      const onUp = () => {
        dragging.current = false;
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [setPanelWidth],
  );

  return (
    <div
      className="detail-resize"
      role="separator"
      aria-orientation="vertical"
      aria-label={t("detail.resize")}
      onPointerDown={onPointerDown}
      onDoubleClick={() => setPanelWidth(PANEL_DEFAULT_WIDTH)}
    >
      <GripVertical size={12} strokeWidth={1.5} />
    </div>
  );
}
