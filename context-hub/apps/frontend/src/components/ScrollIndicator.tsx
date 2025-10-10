import { ChevronDown } from 'lucide-react';

interface ScrollIndicatorProps {
  className?: string;
}

export function ScrollIndicator({ className = '' }: ScrollIndicatorProps) {
  return (
    <div className={`absolute bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center scroll-indicator z-10 ${className}`}>
      <p className="text-gray-400 text-xs mb-2 font-medium">스크롤하여 더 보기</p>
      <ChevronDown className="w-5 h-5 text-gray-400" />
    </div>
  );
}
