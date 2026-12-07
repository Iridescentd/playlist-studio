import SpicetifyReact from "react";
import { fmt, getT } from "../i18n";
import type { Language, TrackItem } from "../types";
import { PlayIcon, SaveIcon } from "./Icons";

const React = SpicetifyReact;
const { useMemo, useState } = React;

function formatTrackMs(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatTotalMs(ms: number): string {
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

type ResultViewProps = {
  lang: Language;
  tracks: TrackItem[];
  onGoToEditor: () => void;
  onPlayAll: (startUri?: string) => void;
  onAddToQueue: () => void;
  onOpenSavePlaylist: () => void;
  onRemoveTrack: (index: number) => void;
  onMoveTrack: (fromIndex: number, toIndex: number) => void;
};

export function ResultView({
  lang,
  tracks,
  onGoToEditor,
  onPlayAll,
  onAddToQueue,
  onOpenSavePlaylist,
  onRemoveTrack,
  onMoveTrack,
}: ResultViewProps) {
  const t = getT(lang);
  const [query, setQuery] = useState("");

  const totalDurationMs = useMemo(
    () => tracks.reduce((sum, item) => sum + (item.durationMs || 0), 0),
    [tracks]
  );

  const visibleRows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tracks
      .map((track, originalIndex) => ({ track, originalIndex }))
      .filter(({ track }) => {
        if (!needle) return true;
        return (
          track.name.toLowerCase().includes(needle) ||
          track.artists.join(", ").toLowerCase().includes(needle) ||
          track.album.toLowerCase().includes(needle)
        );
      });
  }, [tracks, query]);

  if (tracks.length === 0) {
    return (
      <div className="ps-result-empty">
        <h2>{t.result.emptyTitle}</h2>
        <p>{t.result.emptyDesc}</p>
        <button type="button" className="ps-btn-primary" onClick={onGoToEditor}>
          {t.result.goToEditor}
        </button>
      </div>
    );
  }

  return (
    <div className="ps-result-page">
      <div className="ps-result-header">
        <div className="ps-result-stats">
          <h2 id="ps-result-table-title">{fmt(t.result.totalTracks, { n: tracks.length })}</h2>
          <span className="ps-result-dur">{fmt(t.result.totalDuration, { d: formatTotalMs(totalDurationMs) })}</span>
        </div>

        <div className="ps-result-actions">
          <input
            type="search"
            className="ps-result-search"
            aria-label={t.result.filterPlaceholder}
            placeholder={t.result.filterPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="ps-btn-primary" onClick={() => onPlayAll()}>
            <PlayIcon size={14} />
            <span>{t.result.playAll}</span>
          </button>
          <button type="button" className="ps-btn-secondary" onClick={onAddToQueue}>
            {t.result.addToQueue}
          </button>
          <button type="button" className="ps-btn-secondary" onClick={onOpenSavePlaylist}>
            <SaveIcon size={14} />
            <span>{t.result.savePlaylist}</span>
          </button>
        </div>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-labelledby="ps-result-table-title"
        className="ps-table-wrapper"
      >
        <table className="ps-result-table">
          <thead>
            <tr>
              <th scope="col" className="col-idx">{t.result.colIndex}</th>
              <th scope="col" className="col-track">{t.result.colTrack}</th>
              <th scope="col" className="col-album">{t.result.colAlbum}</th>
              <th scope="col" className="col-source">{t.result.colSource}</th>
              <th scope="col" className="col-dur">{t.result.colDuration}</th>
              <th scope="col" className="col-act">{t.result.colActions}</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map(({ track, originalIndex }, displayIdx) => (
              <tr
                key={`${track.uri}-${originalIndex}`}
                className={displayIdx >= 20 ? "ps-track-row-deferred" : undefined}
              >
                <td className="col-idx">
                  <button
                    type="button"
                    className="ps-row-play"
                    title={t.result.playAll}
                    aria-label={`Play ${track.name}`}
                    onClick={() => onPlayAll(track.uri)}
                  >
                    {originalIndex + 1}
                  </button>
                </td>
                <th scope="row" className="col-track">
                  <div className="ps-track-cell">
                    {track.albumImage ? (
                      <img src={track.albumImage} alt="" className="ps-track-cover" loading="lazy" />
                    ) : (
                      <div className="ps-track-cover ps-cover-placeholder" />
                    )}
                    <div className="ps-track-meta">
                      <span className="ps-track-name single-line">
                        {track.name}
                        {track.explicit && <span className="ps-explicit-badge">E</span>}
                      </span>
                      <span className="ps-track-artist single-line">{track.artists.join(", ")}</span>
                    </div>
                  </div>
                </th>
                <td className="col-album">
                  <span className="single-line">{track.album}</span>
                </td>
                <td className="col-source">
                  <span className="ps-source-chip single-line">{track.sourceLabel}</span>
                </td>
                <td className="col-dur">{formatTrackMs(track.durationMs)}</td>
                <td className="col-act">
                  <div className="ps-row-actions">
                    <button
                      type="button"
                      className="ps-icon-btn"
                      disabled={originalIndex === 0}
                      title={t.result.moveUp}
                      aria-label={`${t.result.moveUp}: ${track.name}`}
                      onClick={() => onMoveTrack(originalIndex, originalIndex - 1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="ps-icon-btn"
                      disabled={originalIndex === tracks.length - 1}
                      title={t.result.moveDown}
                      aria-label={`${t.result.moveDown}: ${track.name}`}
                      onClick={() => onMoveTrack(originalIndex, originalIndex + 1)}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="ps-icon-btn ps-icon-danger"
                      title={t.result.removeTrack}
                      aria-label={`${t.result.removeTrack}: ${track.name}`}
                      onClick={() => onRemoveTrack(originalIndex)}
                    >
                      ×
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
