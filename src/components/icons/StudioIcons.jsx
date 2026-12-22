import React from 'react';

const baseProps = (size = 18, className = '') => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  'aria-hidden': 'true',
  className: className || undefined,
});

export function BrandCrestIcon({ size = 22, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="2" y="2" width="20" height="20" rx="6" fill="#3B5BDB" />
      <rect x="10.5" y="2" width="11.5" height="11.5" rx="4" fill="#0F9488" fillOpacity="0.86" />
      <path d="M8.5 8.5L5.2 12L8.5 15.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15.5 8.5L18.8 12L15.5 15.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function RunIcon({ size = 18, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="9.5" fill="#15803D" fillOpacity="0.16" />
      <path d="M9 7.2C9 6.3 10 5.8 10.7 6.3L17.9 11C18.6 11.4 18.6 12.6 17.9 13L10.7 17.7C10 18.2 9 17.7 9 16.8V7.2Z" fill="#16A34A" />
      <path d="M9 12H18.2L10.7 17.7C10 18.2 9 17.7 9 16.8V12Z" fill="#15803D" />
    </svg>
  );
}

export function HeroRunPlayIcon({ size = 15, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M7 5C7 4 8.1 3.4 9 4L19 10.8C19.8 11.4 19.8 12.6 19 13.2L9 20C8.1 20.6 7 20 7 19V5Z" fill="#FFFFFF" />
      <path d="M7 12H19.4L9 20C8.1 20.6 7 20 7 19V12Z" fill="#DCFCE7" />
    </svg>
  );
}

export function TemplatesIcon({ size = 18, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="3" y="3" width="8.5" height="8.5" rx="2.2" fill="#3B5BDB" />
      <rect x="13" y="3" width="8" height="8.5" rx="2.2" fill="#93A8F4" />
      <rect x="3" y="13" width="8.5" height="8" rx="2.2" fill="#64748B" fillOpacity="0.65" />
      <rect x="13" y="13" width="8" height="8" rx="2.2" fill="#3B5BDB" fillOpacity="0.72" />
    </svg>
  );
}

export function TutorialsIcon({ size = 18, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M3 6A2.5 2.5 0 0 1 5.5 3.5H11.5V20H5.5A2.5 2.5 0 0 1 3 17.5V6Z" fill="#0F9488" />
      <path d="M12.5 3.5H18.5A2.5 2.5 0 0 1 21 6V17.5A2.5 2.5 0 0 1 18.5 20H12.5V3.5Z" fill="#7ADFD4" />
      <rect x="5.5" y="7.5" width="4" height="1.8" rx="0.9" fill="#FFFFFF" fillOpacity="0.88" />
    </svg>
  );
}

export function CodeIcon({ size = 18, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="2.5" y="3.5" width="19" height="17" rx="4.5" fill="#3B5BDB" fillOpacity="0.14" />
      <path d="M9.5 8.5L5.8 12L9.5 15.5" stroke="#3B5BDB" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14.5 8.5L18.2 12L14.5 15.5" stroke="#0F9488" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ConsoleIcon({ size = 18, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="2.5" y="3.5" width="19" height="17" rx="4.5" fill="#334155" />
      <path d="M6.8 9L10.2 12L6.8 15" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="12" y="14" width="5.5" height="2" rx="1" fill="#93A8F4" />
    </svg>
  );
}

export function NewFileIcon({ size = 17, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M5 4.5C5 3.1 6.1 2 7.5 2H14L19 7V19.5C19 20.9 17.9 22 16.5 22H7.5C6.1 22 5 20.9 5 19.5V4.5Z" fill="var(--icon-muted, #64748B)" fillOpacity="0.24" stroke="var(--icon-slate, #475569)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M14 2L19 7H15.5C14.7 7 14 6.3 14 5.5V2Z" fill="var(--icon-accent, #3B5BDB)" />
      <rect x="11" y="10" width="2" height="7" rx="1" fill="var(--icon-slate, #475569)" />
      <rect x="8.5" y="12.5" width="7" height="2" rx="1" fill="var(--icon-slate, #475569)" />
    </svg>
  );
}

export function SaveIcon({ size = 17, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="3" y="3" width="18" height="18" rx="4.5" fill="var(--icon-muted, #64748B)" fillOpacity="0.22" />
      <rect x="6.5" y="3" width="11" height="5.8" rx="1.5" fill="var(--icon-accent, #3B5BDB)" />
      <rect x="6.5" y="12.5" width="11" height="6.5" rx="2" fill="var(--icon-slate, #475569)" fillOpacity="0.82" />
    </svg>
  );
}

export function LoadIcon({ size = 17, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M2.5 6.5C2.5 4.8 3.8 3.5 5.5 3.5H9.6L11.6 6H18.5C20.2 6 21.5 7.3 21.5 9V17.5C21.5 19.2 20.2 20.5 18.5 20.5H5.5C3.8 20.5 2.5 19.2 2.5 17.5V6.5Z" fill="var(--icon-muted, #64748B)" fillOpacity="0.24" />
      <rect x="2.5" y="9" width="19" height="11.5" rx="3.5" fill="var(--icon-slate, #475569)" fillOpacity="0.84" />
      <path d="M12 17V11.5M12 11.5L9.5 14M12 11.5L14.5 14" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CameraIcon({ size = 17, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M7.5 4.5H16.5L18 7H20C21.1 7 22 7.9 22 9V18.5C22 19.6 21.1 20.5 20 20.5H4C2.9 20.5 2 19.6 2 18.5V9C2 7.9 2.9 7 4 7H6L7.5 4.5Z" fill="var(--icon-muted, #64748B)" fillOpacity="0.24" />
      <rect x="2.5" y="7.5" width="19" height="12.5" rx="3.5" fill="var(--icon-slate, #475569)" fillOpacity="0.86" />
      <circle cx="12" cy="13.8" r="3.6" fill="#F8FAFC" />
      <circle cx="12" cy="13.8" r="1.8" fill="var(--icon-accent, #3B5BDB)" />
    </svg>
  );
}

export function ShortcutsIcon({ size = 17, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="2.5" y="4.5" width="19" height="15" rx="4" fill="var(--icon-muted, #64748B)" fillOpacity="0.20" />
      <rect x="5" y="7.5" width="4" height="3.2" rx="1" fill="var(--icon-slate, #475569)" />
      <rect x="10.2" y="7.5" width="4" height="3.2" rx="1" fill="var(--icon-accent, #3B5BDB)" />
      <rect x="15.4" y="7.5" width="3.6" height="3.2" rx="1" fill="var(--icon-slate, #475569)" />
      <rect x="6.5" y="13.2" width="11" height="2.8" rx="1.2" fill="var(--icon-slate, #475569)" fillOpacity="0.84" />
    </svg>
  );
}

export function ComfortIcon({ size = 17, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="2.5" y="3" width="19" height="18" rx="4.5" fill="var(--icon-accent, #3B5BDB)" fillOpacity="0.16" />
      <path d="M6.8 7.4H17.2M12 7.4V17.4" stroke="var(--icon-slate, #475569)" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="17" cy="15.6" r="2.1" fill="var(--icon-teal, #0F9488)" />
    </svg>
  );
}

export function ThemeSunIcon({ size = 17, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="9" fill="#D97706" fillOpacity="0.16" />
      <circle cx="12" cy="12" r="4.5" fill="#D97706" />
      <path d="M12 4V5.6M12 18.4V20M4 12H5.6M18.4 12H20M6.4 6.4L7.5 7.5M16.5 16.5L17.6 17.6M17.6 6.4L16.5 7.5M7.5 16.5L6.4 17.6" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ThemeMoonIcon({ size = 17, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="9" fill="#3B5BDB" fillOpacity="0.14" />
      <path d="M15 5.6A6.5 6.5 0 1 0 18.4 15A5.4 5.4 0 1 1 15 5.6Z" fill="#3B5BDB" />
    </svg>
  );
}

export function CopyIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="4" y="3" width="11.5" height="14" rx="3" fill="var(--icon-muted, #64748B)" fillOpacity="0.28" />
      <rect x="8.5" y="7" width="11.5" height="14" rx="3" fill="var(--icon-slate, #475569)" />
      <rect x="11" y="10.5" width="6.5" height="1.6" rx="0.8" fill="#F8FAFC" />
      <rect x="11" y="14" width="4.5" height="1.6" rx="0.8" fill="#CBD5E1" />
    </svg>
  );
}

export function CheckIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="9.5" fill="#15803D" fillOpacity="0.18" />
      <path d="M7.5 12.2L10.6 15.3L16.8 9" stroke="#22C55E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DownloadIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="3.5" y="16.5" width="17" height="3.6" rx="1.8" fill="var(--icon-muted, #64748B)" fillOpacity="0.52" />
      <path d="M12 4V13.8M12 13.8L7.8 9.6M12 13.8L16.2 9.6" stroke="var(--icon-accent, #3B5BDB)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HidePanelIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="3" y="4" width="18" height="16" rx="4" fill="var(--icon-muted, #64748B)" fillOpacity="0.24" />
      <rect x="13" y="6" width="6" height="12" rx="2" fill="var(--icon-slate, #475569)" />
      <path d="M7.5 9.5L10.5 12L7.5 14.5" stroke="var(--icon-accent, #3B5BDB)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ShowPanelIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="3" y="4" width="18" height="16" rx="4" fill="var(--icon-accent, #3B5BDB)" fillOpacity="0.18" />
      <rect x="13" y="6" width="6" height="12" rx="2" fill="var(--icon-accent, #3B5BDB)" />
      <path d="M10.5 9.5L7.5 12L10.5 14.5" stroke="var(--icon-teal, #0F9488)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ExpandModalIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="3" y="3" width="18" height="18" rx="4" fill="var(--icon-muted, #64748B)" fillOpacity="0.20" />
      <path d="M14 6.5H17.5V10M10 17.5H6.5V14M17.2 6.8L13.5 10.5M6.8 17.2L10.5 13.5" stroke="var(--icon-slate, #475569)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CloseIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="9.5" fill="var(--icon-muted, #64748B)" fillOpacity="0.18" />
      <path d="M8.8 8.8L15.2 15.2M15.2 8.8L8.8 15.2" stroke="var(--icon-slate, #475569)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function LangBadgeIcon({ language = 'python', size = 16, className }) {
  if (language === 'javascript') {
    return (
      <svg {...baseProps(size, className)}>
        <rect x="2" y="2" width="20" height="20" rx="5" fill="#D97706" />
        <text x="12" y="15.8" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800" fontFamily="system-ui, sans-serif">JS</text>
      </svg>
    );
  }
  if (language === 'java') {
    return (
      <svg {...baseProps(size, className)}>
        <rect x="2" y="2" width="20" height="20" rx="5" fill="#BE3455" />
        <path d="M7.5 12.5H14.5V15.5C14.5 17.2 13 18.5 11 18.5C9 18.5 7.5 17.2 7.5 15.5V12.5Z" fill="#FFF1F2" />
        <path d="M14.5 13H16C16.8 13 17.5 13.7 17.5 14.5C17.5 15.3 16.8 16 16 16H14.5" stroke="#FFE4E6" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg {...baseProps(size, className)}>
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#3B5BDB" />
      <path d="M7 10.5C7 8.5 8.5 7 10.5 7H14.5C15.6 7 16.5 7.9 16.5 9V11.5H9.5C8.1 11.5 7 10.5 7 10.5Z" fill="#E0E7FF" />
      <path d="M17 13.5C17 15.5 15.5 17 13.5 17H9.5C8.4 17 7.5 16.1 7.5 15V12.5H14.5C15.9 12.5 17 13.5 17 13.5Z" fill="#93A8F4" />
    </svg>
  );
}

export function AlertIcon({ size = 18, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M10.4 3.8C11.1 2.6 12.9 2.6 13.6 3.8L21.1 17.2C21.8 18.5 20.9 20 19.5 20H4.5C3.1 20 2.2 18.5 2.9 17.2L10.4 3.8Z" fill="#BE3455" fillOpacity="0.18" />
      <path d="M12 8.5V13.5" stroke="#BE3455" strokeWidth="2.3" strokeLinecap="round" />
      <circle cx="12" cy="16.8" r="1.3" fill="#BE3455" />
    </svg>
  );
}

export function SearchIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="10.8" cy="10.8" r="6.8" fill="#3B5BDB" fillOpacity="0.16" stroke="#3B5BDB" strokeWidth="2.1" />
      <path d="M16 16L20.2 20.2" stroke="#0F9488" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function ClockIcon({ size = 15, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="9" fill="#3B5BDB" fillOpacity="0.15" />
      <path d="M12 7.5V12.2L15.2 14" stroke="#3B5BDB" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AwardIcon({ size = 15, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="9.2" r="5.8" fill="#D97706" fillOpacity="0.22" stroke="#D97706" strokeWidth="1.8" />
      <path d="M9 14.3L7.5 21L12 18.6L16.5 21L15 14.3" fill="#D97706" fillOpacity="0.82" />
    </svg>
  );
}

export function CheckCircleIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="9.5" fill="#15803D" fillOpacity="0.18" />
      <path d="M7.6 12.2L10.6 15.2L16.5 9.1" stroke="#16A34A" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function InfoDuotoneIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="9.5" fill="#3B5BDB" fillOpacity="0.16" />
      <path d="M12 11V16.2" stroke="#3B5BDB" strokeWidth="2.3" strokeLinecap="round" />
      <circle cx="12" cy="7.8" r="1.3" fill="#0F9488" />
    </svg>
  );
}

export function HelpCircleDuotoneIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="9.5" fill="#0F9488" fillOpacity="0.16" />
      <path d="M9.4 9.2A2.7 2.7 0 0 1 14.7 9.9C14.7 11.4 12.2 12 12.2 13.7" stroke="#0F9488" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="12.1" cy="16.8" r="1.25" fill="#3B5BDB" />
    </svg>
  );
}

export function GridIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="3.5" y="3.5" width="7.2" height="7.2" rx="2" fill="#3B5BDB" />
      <rect x="13.3" y="3.5" width="7.2" height="7.2" rx="2" fill="#93A8F4" />
      <rect x="3.5" y="13.3" width="7.2" height="7.2" rx="2" fill="#64748B" fillOpacity="0.65" />
      <rect x="13.3" y="13.3" width="7.2" height="7.2" rx="2" fill="#0F9488" />
    </svg>
  );
}

export function ListIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="3.5" y="5" width="4" height="3.2" rx="1.2" fill="#3B5BDB" />
      <rect x="9.5" y="5.5" width="11" height="2.2" rx="1.1" fill="#64748B" fillOpacity="0.65" />
      <rect x="3.5" y="10.4" width="4" height="3.2" rx="1.2" fill="#0F9488" />
      <rect x="9.5" y="10.9" width="11" height="2.2" rx="1.1" fill="#64748B" fillOpacity="0.65" />
      <rect x="3.5" y="15.8" width="4" height="3.2" rx="1.2" fill="#3B5BDB" />
      <rect x="9.5" y="16.3" width="11" height="2.2" rx="1.1" fill="#64748B" fillOpacity="0.65" />
    </svg>
  );
}

export function ArrowRightIcon({ size = 15, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M5 12H18.5M18.5 12L13 6.8M18.5 12L13 17.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ArrowLeftIcon({ size = 15, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M19 12H5.5M5.5 12L11 6.8M5.5 12L11 17.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ChevronDownIcon({ size = 15, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M6.5 9.5L12 15L17.5 9.5" stroke="var(--icon-muted, #64748B)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ChevronUpIcon({ size = 15, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M6.5 14.5L12 9L17.5 14.5" stroke="var(--icon-accent, #3B5BDB)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MinusIcon({ size = 15, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="5" y="10.8" width="14" height="2.4" rx="1.2" fill="var(--icon-muted, #64748B)" />
    </svg>
  );
}

export function EnterKeyIcon({ size = 15, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M18.5 6V11.5C18.5 13.2 17.2 14.5 15.5 14.5H6.5M6.5 14.5L10.2 10.8M6.5 14.5L10.2 18.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function UndoIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M8.5 7H14.5A5.5 5.5 0 0 1 14.5 18H10.5" stroke="var(--icon-muted, #64748B)" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M9.5 4L5.5 7.2L9.5 10.4" stroke="var(--icon-accent, #3B5BDB)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function RedoIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M15.5 7H9.5A5.5 5.5 0 0 0 9.5 18H13.5" stroke="var(--icon-muted, #64748B)" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M14.5 4L18.5 7.2L14.5 10.4" stroke="var(--icon-accent, #3B5BDB)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ZoomInIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="10.8" cy="10.8" r="6.8" fill="var(--icon-accent, #3B5BDB)" fillOpacity="0.16" stroke="var(--icon-slate, #475569)" strokeWidth="2" />
      <path d="M10.8 8V13.6M8 10.8H13.6" stroke="var(--icon-accent, #3B5BDB)" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 16L19.8 19.8" stroke="var(--icon-slate, #475569)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function ZoomOutIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="10.8" cy="10.8" r="6.8" fill="var(--icon-muted, #64748B)" fillOpacity="0.14" stroke="var(--icon-slate, #475569)" strokeWidth="2" />
      <path d="M8 10.8H13.6" stroke="var(--icon-slate, #475569)" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 16L19.8 19.8" stroke="var(--icon-slate, #475569)" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function FitCanvasIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M4 9V5.5C4 4.7 4.7 4 5.5 4H9M15 4H18.5C19.3 4 20 4.7 20 5.5V9M20 15V18.5C20 19.3 19.3 20 18.5 20H15M9 20H5.5C4.7 20 4 19.3 4 18.5V15" stroke="var(--icon-accent, #3B5BDB)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="8.5" y="8.5" width="7" height="7" rx="1.8" fill="var(--icon-teal, #0F9488)" fillOpacity="0.82" />
    </svg>
  );
}

export function CleanCanvasIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="3.5" y="4" width="11" height="4.5" rx="2" fill="var(--icon-accent, #3B5BDB)" />
      <rect x="5.5" y="10" width="13.5" height="4.5" rx="2" fill="var(--icon-teal, #0F9488)" fillOpacity="0.88" />
      <rect x="3.5" y="16" width="9" height="4" rx="2" fill="var(--icon-muted, #64748B)" fillOpacity="0.72" />
    </svg>
  );
}

export function SplitViewIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="3" y="3.5" width="18" height="17" rx="3.8" fill="var(--icon-accent, #3B5BDB)" fillOpacity="0.16" stroke="var(--icon-slate, #475569)" strokeWidth="1.6" />
      <rect x="5.5" y="6" width="13" height="4.8" rx="1.6" fill="var(--icon-accent, #3B5BDB)" fillOpacity="0.88" />
      <rect x="5.5" y="12.8" width="13" height="5.2" rx="1.6" fill="var(--icon-teal, #0F9488)" fillOpacity="0.88" />
    </svg>
  );
}

export function SidebarToggleIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="3" y="4" width="18" height="16" rx="3.8" fill="var(--icon-accent, #3B5BDB)" fillOpacity="0.16" stroke="var(--icon-slate, #475569)" strokeWidth="1.6" />
      <rect x="5" y="6" width="5.2" height="12" rx="1.8" fill="var(--icon-accent, #3B5BDB)" />
    </svg>
  );
}

export function LineNumberIcon({ size = 15, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="3.5" y="5" width="3.5" height="2.4" rx="1" fill="var(--icon-accent, #3B5BDB)" />
      <rect x="9" y="5.2" width="11.5" height="2" rx="1" fill="var(--icon-muted, #64748B)" fillOpacity="0.72" />
      <rect x="3.5" y="10.8" width="3.5" height="2.4" rx="1" fill="var(--icon-teal, #0F9488)" />
      <rect x="9" y="11" width="9.5" height="2" rx="1" fill="var(--icon-muted, #64748B)" fillOpacity="0.72" />
      <rect x="3.5" y="16.6" width="3.5" height="2.4" rx="1" fill="var(--icon-accent, #3B5BDB)" />
      <rect x="9" y="16.8" width="11" height="2" rx="1" fill="var(--icon-muted, #64748B)" fillOpacity="0.72" />
    </svg>
  );
}

export function StepOverIcon({ size = 15, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M5 13C5 8.5 8.5 5 13 5C16.2 5 18.8 6.8 19.6 9.5" stroke="var(--icon-accent, #3B5BDB)" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M16.5 9.5L20 10.5L20.5 6.8" stroke="var(--icon-accent, #3B5BDB)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12.5" cy="16.5" r="2.6" fill="var(--icon-teal, #0F9488)" />
    </svg>
  );
}

export function PauseIcon({ size = 15, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="6.5" y="5.5" width="4" height="13" rx="1.5" fill="var(--icon-accent, #3B5BDB)" />
      <rect x="13.5" y="5.5" width="4" height="13" rx="1.5" fill="var(--icon-teal, #0F9488)" />
    </svg>
  );
}

export function FolderIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M3 6.5C3 4.8 4.3 3.5 6 3.5H9.8L11.8 5.8H18C19.7 5.8 21 7.1 21 8.8V17.5C21 19.2 19.7 20.5 18 20.5H6C4.3 20.5 3 19.2 3 17.5V6.5Z" fill="#3B5BDB" fillOpacity="0.20" />
      <rect x="3" y="8.5" width="18" height="12" rx="3.4" fill="#3B5BDB" fillOpacity="0.86" />
    </svg>
  );
}

export function ShareIcon({ size = 15, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="17.5" cy="6.2" r="2.8" fill="var(--icon-teal, #0F9488)" />
      <circle cx="6.5" cy="12" r="2.8" fill="var(--icon-accent, #3B5BDB)" />
      <circle cx="17.5" cy="17.8" r="2.8" fill="var(--icon-accent, #3B5BDB)" />
      <path d="M9 10.7L15 7.4M9 13.3L15 16.6" stroke="var(--icon-muted, #64748B)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function SparklesIcon({ size = 16, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M12 3L13.8 8.2L19 10L13.8 11.8L12 17L10.2 11.8L5 10L10.2 8.2L12 3Z" fill="#3B5BDB" />
      <path d="M18.5 14L19.4 16.6L22 17.5L19.4 18.4L18.5 21L17.6 18.4L15 17.5L17.6 16.6L18.5 14Z" fill="#0F9488" />
    </svg>
  );
}

export function HomeIcon({ size = 15, className }) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M4 10.5L12 4L20 10.5V19C20 19.8 19.3 20.5 18.5 20.5H5.5C4.7 20.5 4 19.8 4 19V10.5Z" fill="var(--icon-accent, #3B5BDB)" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M9.5 20.5V14.5H14.5V20.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
