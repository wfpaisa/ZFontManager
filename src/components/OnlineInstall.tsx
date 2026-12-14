import { Download, RefreshCw } from "lucide-react";
import { useT } from "../lib/i18n";

// The "add to library" control of a list row: a button, or the "In library"
// badge once the family is installed.
export function OnlineInstall({
  installed,
  busy,
  locked,
  onInstall,
}: {
  installed: boolean;
  /** This family is the one being downloaded. */
  busy: boolean;
  /** A download is running (only one at a time). */
  locked: boolean;
  onInstall: () => void;
}) {
  const t = useT();
  if (installed) return <span className="badge online-badge-have">{t("online.inLibrary")}</span>;
  const label = busy ? t("online.downloading") : t("online.addToLibrary");
  return (
    <button
      className="online-install"
      title={label}
      disabled={locked}
      onClick={(e) => {
        e.stopPropagation();
        onInstall();
      }}
    >
      {busy ? <RefreshCw size={14} strokeWidth={1.75} className="spin" /> : <Download size={14} strokeWidth={1.75} />}
      <span>{label}</span>
    </button>
  );
}
