interface IconProps {
  size?: number
  className?: string
}

function Svg({ size = 16, children, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  )
}

// ── Action Icons ──────────────────────────────────────────────

export function IconPlus(props: IconProps) {
  return <Svg {...props}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></Svg>
}

export function IconX(props: IconProps) {
  return <Svg {...props}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Svg>
}

export function IconUpload(props: IconProps) {
  return <Svg {...props}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></Svg>
}

export function IconDownload(props: IconProps) {
  return <Svg {...props}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></Svg>
}

export function IconCopy(props: IconProps) {
  return <Svg {...props}><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></Svg>
}

export function IconExternalLink(props: IconProps) {
  return <Svg {...props}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></Svg>
}

export function IconLink(props: IconProps) {
  return <Svg {...props}><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></Svg>
}

export function IconCheck(props: IconProps) {
  return <Svg {...props}><polyline points="20 6 9 17 4 12" /></Svg>
}

export function IconAlertTriangle(props: IconProps) {
  return <Svg {...props}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><path d="M12 9v4" /><path d="M12 17h.01" /></Svg>
}

export function IconChevronDown(props: IconProps) {
  return <Svg {...props}><path d="m6 9 6 6 6-6" /></Svg>
}

export function IconFileText(props: IconProps) {
  return <Svg {...props}><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><line x1="10" y1="9" x2="8" y2="9" /></Svg>
}

export function IconBraces(props: IconProps) {
  return <Svg {...props}><path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1" /><path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1" /></Svg>
}

// ── Section Icons ─────────────────────────────────────────────

export function IconSliders(props: IconProps) {
  return <Svg {...props}><line x1="21" y1="4" x2="14" y2="4" /><line x1="10" y1="4" x2="3" y2="4" /><line x1="21" y1="12" x2="12" y2="12" /><line x1="8" y1="12" x2="3" y2="12" /><line x1="21" y1="20" x2="16" y2="20" /><line x1="12" y1="20" x2="3" y2="20" /><line x1="14" y1="2" x2="14" y2="6" /><line x1="8" y1="10" x2="8" y2="14" /><line x1="16" y1="18" x2="16" y2="22" /></Svg>
}

export function IconPaintbrush(props: IconProps) {
  return <Svg {...props}><path d="m14.622 17.896-9.55-9.55c-.44-.439-.44-1.152 0-1.591a6.168 6.168 0 0 1 8.723 0l5.194 5.194a6.168 6.168 0 0 1 0 8.723c-.44.44-1.152.44-1.591 0Z" /><path d="m11.5 6.5 4 4" /><path d="m6.75 11.25 4 4" /><path d="M4.073 13.5H3v5.857A2.643 2.643 0 0 0 5.643 22h5.857v-1.073A2.643 2.643 0 0 0 8.857 18.28 2.643 2.643 0 0 0 6.214 15.64 2.643 2.643 0 0 0 4.073 13.5" /></Svg>
}

export function IconEye(props: IconProps) {
  return <Svg {...props}><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></Svg>
}
