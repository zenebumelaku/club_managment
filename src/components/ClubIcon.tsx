import React, { useState } from 'react';
import {
  Bot,
  Gavel,
  Leaf,
  Code2,
  Scale,
  HeartHandshake,
  Music,
  TrendingUp,
  Trophy,
  ShieldCheck,
} from 'lucide-react';
import { Club } from '../types/unisphere';

export const BrandLogo: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const [imgError, setImgError] = useState(false);
  const heightClass = size === 'lg' ? 'h-14' : size === 'sm' ? 'h-9' : 'h-11';

  if (imgError) {
    return (
      <div className={`${heightClass} px-3 rounded bg-primary text-on-primary flex items-center gap-2 shrink-0`}>
        <ShieldCheck className="w-5 h-5 text-gold" aria-hidden="true" />
        <span className="font-title text-sm font-bold whitespace-nowrap">Addis Ababa University</span>
      </div>
    );
  }

  return (
    <img
      src="/assets/aistudio/image_f39c9f_ea6a8d4e.png"
      alt="Addis Ababa University"
      onError={() => setImgError(true)}
      className={`${heightClass} w-auto max-w-full object-contain shrink-0`}
    />
  );
};

export const ClubIcon: React.FC<{ iconName: Club['iconName']; className?: string }> = ({
  iconName,
  className = 'w-6 h-6',
}) => {
  switch (iconName) {
    case 'smart_toy':
      return <Bot className={className} aria-hidden="true" />;
    case 'gavel':
      return <Gavel className={className} aria-hidden="true" />;
    case 'eco':
      return <Leaf className={className} aria-hidden="true" />;
    case 'code':
      return <Code2 className={className} aria-hidden="true" />;
    case 'balance':
      return <Scale className={className} aria-hidden="true" />;
    case 'volunteer_activism':
      return <HeartHandshake className={className} aria-hidden="true" />;
    case 'music_note':
      return <Music className={className} aria-hidden="true" />;
    case 'trending_up':
      return <TrendingUp className={className} aria-hidden="true" />;
    case 'sports_soccer':
      return <Trophy className={className} aria-hidden="true" />;
    default:
      return <Bot className={className} aria-hidden="true" />;
  }
};
