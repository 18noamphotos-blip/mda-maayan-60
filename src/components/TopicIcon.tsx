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

export function MdaStarLogo({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 128 128" className={className} aria-label="סמל מדא">
      <rect width="128" height="128" rx="28" fill="#FFFFFF" />
      <rect
        x="5"
        y="5"
        width="118"
        height="118"
        rx="24"
        fill="none"
        stroke="#FEE2E2"
        strokeWidth="4"
      />
      <g fill="none" stroke="#DC1F26" strokeWidth="8.5" strokeLinejoin="miter">
        <polygon points="64,19 103,87 25,87" />
        <polygon points="64,109 25,41 103,41" />
      </g>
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
