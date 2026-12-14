import { useVirtualizer } from "@tanstack/react-virtual";
import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { spring, staggerDelay } from "../design/springs";
import { COVER_GAP, coverGeometry } from "../lib/coverGrid";
import type { OnlineLayout } from "../lib/onlineLayout";

// The three arrangements of the library (FontGrid, FontList, CardView) for a
// list of online families. It reuses their CSS classes, so grid, list and
// cards look the same in Online as they do in the library.

export interface OnlineScrollerProps<T> {
  items: T[];
  layout: OnlineLayout;
  getKey: (item: T) => string;
  /** Guess for the height of a wide card, before it is measured. */
  cardEstimate: number;
  /** Header cells of the list view; must match the columns of `renderRow`. */
  listHeader: ReactNode;
  /** Class that sets the columns of the list header and rows. */
  listClass: string;
  /** Height of one list row in px. */
  listRowHeight: number;
  renderCard: (item: T) => ReactNode;
  renderRow: (item: T) => ReactNode;
  renderTile: (item: T) => ReactNode;
}

export function OnlineScroller<T>(props: OnlineScrollerProps<T>) {
  if (props.layout === "list") return <ListScroller {...props} />;
  if (props.layout === "cards") return <TileScroller {...props} />;
  return <CardScroller {...props} />;
}

function CardScroller<T>({ items, getKey, cardEstimate, renderCard }: OnlineScrollerProps<T>) {
  const parentRef = useRef<HTMLDivElement>(null);
  const mountedAt = useRef(Date.now());
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => cardEstimate,
    overscan: 6,
    getItemKey: (i) => getKey(items[i]),
  });
  const arriving = Date.now() - mountedAt.current < 1200;

  return (
    <div ref={parentRef} className="grid-scroll">
      <div className="grid-inner" style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
        {virtualizer.getVirtualItems().map((item) => (
          <div
            key={item.key}
            data-index={item.index}
            ref={virtualizer.measureElement}
            className="grid-row"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              transform: `translateY(${item.start}px)`,
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...spring, delay: arriving ? staggerDelay(Math.min(item.index, 24)) : 0 }}
            >
              {renderCard(items[item.index])}
            </motion.div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ListScroller<T>({ items, getKey, listHeader, listClass, listRowHeight, renderRow }: OnlineScrollerProps<T>) {
  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => listRowHeight,
    overscan: 20,
    getItemKey: (i) => getKey(items[i]),
  });

  return (
    <div className="list-wrap">
      <div className={`list-header ${listClass}`}>{listHeader}</div>
      <div ref={parentRef} className="list-scroll">
        <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
          {virtualizer.getVirtualItems().map((item) => (
            <div
              key={item.key}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: listRowHeight,
                transform: `translateY(${item.start}px)`,
              }}
            >
              {renderRow(items[item.index])}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TileScroller<T>({ items, getKey, renderTile }: OnlineScrollerProps<T>) {
  const parentRef = useRef<HTMLDivElement>(null);
  const mountedAt = useRef(Date.now());
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = parentRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { cols, rowHeight } = coverGeometry(width);
  const rows = Math.ceil(items.length / cols);
  const virtualizer = useVirtualizer({
    count: rows,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    overscan: 3,
  });

  useLayoutEffect(() => {
    virtualizer.measure();
  }, [virtualizer, rowHeight, cols]);

  const arriving = Date.now() - mountedAt.current < 1200;

  return (
    <div ref={parentRef} className="grid-scroll cards-scroll">
      <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
        {virtualizer.getVirtualItems().map((row) => (
          <div
            key={row.key}
            className="cards-row"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: rowHeight - COVER_GAP,
              transform: `translateY(${row.start}px)`,
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gap: COVER_GAP,
            }}
          >
            {items.slice(row.index * cols, row.index * cols + cols).map((item, i) => (
              <motion.div
                key={getKey(item)}
                className="cards-cell"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...spring, delay: arriving ? staggerDelay(Math.min(row.index * cols + i, 24)) : 0 }}
              >
                {renderTile(item)}
              </motion.div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
