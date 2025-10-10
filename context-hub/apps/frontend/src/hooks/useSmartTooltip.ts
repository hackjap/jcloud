import { useEffect, useState, RefObject, CSSProperties } from 'react';

interface TooltipPosition {
  position: 'left' | 'right' | 'top' | 'bottom';
  classes: string;
  arrowClasses: string;
  style: CSSProperties;
}

export const useSmartTooltip = (
  triggerRef: RefObject<HTMLElement>,
  isVisible: boolean,
  offset: number = 16
): TooltipPosition => {
  const [position, setPosition] = useState<TooltipPosition>({
    position: 'right',
    classes: 'fixed transform -translate-y-1/2 ml-4 z-30',
    arrowClasses:
      'absolute left-0 top-1/2 transform -translate-y-1/2 -translate-x-2',
    style: { top: 0, left: 0 },
  });

  useEffect(() => {
    if (!triggerRef.current || !isVisible) return;

    const updatePosition = () => {
      const rect = triggerRef.current!.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const tooltipWidth = 350; // Approximate tooltip width
      const tooltipHeight = 200; // Approximate tooltip height

      let newPosition: TooltipPosition = {
        position: 'right',
        classes: 'fixed transform -translate-y-1/2 ml-4 z-30',
        arrowClasses:
          'absolute left-0 top-1/2 transform -translate-y-1/2 -translate-x-2',
        style: { top: rect.top + rect.height / 2, left: rect.right + offset },
      };

      // Check if there's enough space on the right
      if (rect.right + tooltipWidth + offset > viewportWidth) {
        // Try left
        if (rect.left - tooltipWidth - offset > 0) {
          newPosition = {
            position: 'left',
            classes:
              'fixed transform -translate-y-1/2 mr-4 z-30 -translate-x-full',
            arrowClasses:
              'absolute right-0 top-1/2 transform -translate-y-1/2 translate-x-2',
            style: {
              top: rect.top + rect.height / 2,
              left: rect.left - offset,
            },
          };
        } else {
          // Try bottom
          if (rect.bottom + tooltipHeight + offset < viewportHeight) {
            newPosition = {
              position: 'bottom',
              classes: 'fixed transform -translate-x-1/2 mt-4 z-30',
              arrowClasses:
                'absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-2',
              style: {
                top: rect.bottom + offset,
                left: rect.left + rect.width / 2,
              },
            };
          } else {
            // Try top
            newPosition = {
              position: 'top',
              classes:
                'fixed transform -translate-x-1/2 -translate-y-full mb-4 z-30',
              arrowClasses:
                'absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-2',
              style: {
                top: rect.top - offset,
                left: rect.left + rect.width / 2,
              },
            };
          }
        }
      }

      setPosition(newPosition);
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('mousemove', updatePosition);

    return () => {
      window.removeEventListener('scroll', updatePosition);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('mousemove', updatePosition);
    };
  }, [triggerRef, isVisible, offset]);

  return position;
};
