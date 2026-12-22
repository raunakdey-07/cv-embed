import type { DraftController } from './useDraft'

/** Asks before a CV from a link replaces a saved one, and offers the way back after. */
export function DraftBanner({ draft }: { draft: DraftController }) {
  if (draft.incoming === 'choose') {
    return (
      <div className="draft-banner" role="region" aria-label="Choose which CV to keep">
        <p>This CV came from a link. Your own saved CV has not been changed, and edits here are not saved until you choose.</p>
        <div className="draft-banner-actions">
          <button type="button" className="secondary-btn" onClick={draft.keepOwn}>Keep my CV</button>
          <button type="button" className="secondary-btn" onClick={draft.adoptIncoming}>Use this one</button>
        </div>
      </div>
    )
  }

  if (draft.incoming === 'replaced') {
    return (
      <div className="draft-banner" role="status">
        <p>This CV replaced the one you had here.</p>
        <div className="draft-banner-actions">
          <button type="button" className="secondary-btn" onClick={draft.undoReplace}>Bring my old CV back</button>
          <button type="button" className="secondary-btn" onClick={draft.dismiss}>Dismiss</button>
        </div>
      </div>
    )
  }

  return null
}
