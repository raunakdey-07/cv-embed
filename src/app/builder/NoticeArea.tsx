import { IconX } from '../../components/ui/Icons'
import type { Notice } from './useNotice'

/**
 * Messages float in one place on screen, so they are seen from any part of the
 * form and never push it around. Both live regions stay on the page: a screen
 * reader only announces what is added to a region it already knows.
 */
export function NoticeArea({ notice, onDismiss }: { notice: Notice | null; onDismiss: () => void }) {
  const box = notice ? (
    <div className={`operation-notice ${notice.tone}`}>
      <span>{notice.message}</span>
      {notice.action ? (
        <button type="button" className="notice-action" onClick={() => { notice.action?.run(); onDismiss() }}>{notice.action.label}</button>
      ) : null}
      {notice.tone === 'error' ? (
        <button type="button" className="notice-dismiss" aria-label="Dismiss message" onClick={onDismiss}><IconX size={14} /></button>
      ) : null}
    </div>
  ) : null

  return (
    <div className="notice-area">
      <div role="status">{notice?.tone === 'info' ? box : null}</div>
      <div role="alert">{notice?.tone === 'error' ? box : null}</div>
    </div>
  )
}
