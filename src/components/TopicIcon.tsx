import {
  Activity,
  Brain,
  Dna,
  Heart,
  HeartPulse,
  ShieldAlert,
  Stethoscope,
  Wind,
} from 'lucide-react';
import type { TopicIconName } from '../types/study';

export function TopicIcon({
  name,
  className = 'w-5 h-5',
}: {
  name: TopicIconName;
  className?: string;
}) {
  switch (name) {
    case 'dna':
      return <Dna className={className} />;
    case 'heart-pulse':
      return <HeartPulse className={className} />;
    case 'stethoscope':
      return <Stethoscope className={className} />;
    case 'shield-alert':
      return <ShieldAlert className={className} />;
    case 'brain':
      return <Brain className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'wind':
      return <Wind className={className} />;
    case 'activity':
    default:
      return <Activity className={className} />;
  }
}

export function StudyPulseLogo({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 128 128" className={className} aria-label="לוגו מרכז הלמידה">
      <rect width="128" height="128" rx="28" fill="#DC1F26" />
      <rect
        x="5"
        y="5"
        width="118"
        height="118"
        rx="24"
        fill="none"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="3"
      />
      <path
        d="M64 103 C61 100.5 23 75.5 23 49.5 C23 35.4 33.8 25 46.5 25 C54.1 25 60.6 28.9 64 34.8 C67.4 28.9 73.9 25 81.5 25 C94.2 25 105 35.4 105 49.5 C105 75.5 67 100.5 64 103 Z"
        fill="#FFFFFF"
      />
      <path
        d="M31 61 H47 L53 47 L61 75 L69 42 L76 66 L81 61 H97"
        fill="none"
        stroke="#DC1F26"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EcgPulseLine({ className = 'w-full h-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 60"
      fill="none"
      className={className}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M0 32 H70 L82 32 L90 22 L98 38 L108 10 L118 50 L127 32 L145 32 L152 26 L160 32 H250 L262 32 L270 22 L278 38 L288 10 L298 50 L307 32 L325 32 L332 26 L340 32 H420"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M0 32 H70 L82 32 L90 22 L98 38 L108 10 L118 50 L127 32 L145 32 L152 26 L160 32 H250 L262 32 L270 22 L278 38 L288 10 L298 50 L307 32 L325 32 L332 26 L340 32 H420"
        stroke="rgba(255,255,255,0.9)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-ecg"
      />
    </svg>
  );
}
