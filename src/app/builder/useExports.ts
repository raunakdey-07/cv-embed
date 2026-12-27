import { useCallback, useState } from 'react'
import { isBlankResume } from '../../lib/contentChecks'
import { createDownloadFileName, withUpdatedTimestamp } from '../../lib/utils'
import type { Resume } from '../../types/resume'
import type { ShowNotice } from './useNotice'

export function downloadText(text: string, fileName: string, type = 'text/plain'): void {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

/** The three ways to save a CV as a file. PDF and Word load their engine on first use. */
export function useExports(resume: Resume, showNotice: ShowNotice) {
  const [busy, setBusy] = useState(false)

  const onDownloadPdf = useCallback(async () => {
    if (isBlankResume(resume)) {
      showNotice('Add your name and at least one section before exporting. The document is empty right now.', 'error')
      return
    }
    try {
      setBusy(true)
      const { downloadResumePdf } = await import('../../pdf/pdfRenderer')
      await downloadResumePdf(resume, createDownloadFileName(resume.basics.name, 'pdf'))
      showNotice('PDF downloaded.')
    } catch (error) {
      if (error instanceof Error && error.name === 'PdfUnsupportedCharactersError') {
        const characters = 'characters' in error && Array.isArray(error.characters)
          ? (error.characters as string[]).slice(0, 6).join(' ')
          : ''
        showNotice(`PDF cannot render ${characters || 'some characters'} in this CV. Use DOCX or replace the unsupported characters.`, 'error')
      } else {
        showNotice('PDF export failed. Your draft is unchanged.', 'error')
      }
    } finally {
      setBusy(false)
    }
  }, [resume, showNotice])

  const onDownloadDocx = useCallback(async () => {
    if (isBlankResume(resume)) {
      showNotice('Add your name and at least one section before exporting. The document is empty right now.', 'error')
      return
    }
    try {
      setBusy(true)
      const { downloadResumeDocx } = await import('../../docx/docxRenderer')
      await downloadResumeDocx(resume, createDownloadFileName(resume.basics.name, 'docx'))
      showNotice('DOCX downloaded.')
    } catch {
      showNotice('DOCX export failed. Your draft is unchanged.', 'error')
    } finally {
      setBusy(false)
    }
  }, [resume, showNotice])

  const onDownloadJson = useCallback(() => {
    try {
      downloadText(JSON.stringify(withUpdatedTimestamp(resume), null, 2), createDownloadFileName(resume.basics.name, 'json'), 'application/json')
      showNotice('JSON downloaded.')
    } catch {
      showNotice('JSON export failed. Your draft is unchanged.', 'error')
    }
  }, [resume, showNotice])

  return { busy, onDownloadPdf, onDownloadDocx, onDownloadJson }
}
