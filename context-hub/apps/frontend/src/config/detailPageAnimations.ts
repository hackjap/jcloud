/**
 * Context Hub - Detail Page Animations
 * "Knowledge Revelation" 애니메이션 시스템
 * 
 * 컨텍스트 상세 페이지만의 고유한 콘텐츠 등장 애니메이션
 * 지식이 천천히 드러나는 과정을 시각화
 */

// Framer Motion types are imported implicitly

// 커스텀 이징 커브 - 자연스럽고 부드러운 움직임
export const EASING = {
  gentle: [0.2, 0, 0.2, 1], // 전체적으로 부드러운 움직임
  reveal: [0.3, 0.1, 0.2, 1], // 헤더 언폴드용
  materialize: [0.2, 0.1, 0.1, 1], // 콘텐츠 등장용
  smooth: [0.4, 0, 0.2, 1] // 일반적인 부드러운 전환
} as const;

/**
 * Knowledge Revelation 3단계 애니메이션 시스템
 */
export const KNOWLEDGE_REVELATION_CONFIG = {
  // 1단계: "Page Entry" - 페이지 진입 (0.0초)
  // 전체 페이지가 책처럼 펼쳐짐
  pageEntry: {
    initial: { 
      opacity: 0, 
      scale: 0.95, 
      rotateX: -3 // 살짝 뒤로 젖혀진 상태 (3D 효과)
    },
    animate: { 
      opacity: 1, 
      scale: 1, 
      rotateX: 0 
    },
    transition: { 
      duration: 0.5, 
      ease: EASING.gentle 
    }
  },

  // 2단계: "Header Unfold" - 헤더 정보 펼침 (0.2초 지연)
  // 헤더가 위에서 아래로 스크롤처럼 등장
  headerUnfold: {
    initial: { 
      opacity: 0, 
      y: -30, 
      clipPath: "inset(0 0 100% 0)" // 위에서부터 클리핑
    },
    animate: { 
      opacity: 1, 
      y: 0, 
      clipPath: "inset(0 0 0% 0)" // 클리핑 해제
    },
    transition: { 
      duration: 0.7, 
      delay: 0.2, 
      ease: EASING.reveal 
    }
  },

  // 3단계: "Content Materialize" - 콘텐츠 물질화 (0.5초 지연)
  // 콘텐츠가 마치 텍스트가 타이핑되듯 나타남
  contentMaterialize: {
    initial: { 
      opacity: 0, 
      y: 40, 
      scale: 0.98, // 살짝 작게 시작
      filter: "blur(2px)" // 초기 블러 효과
    },
    animate: { 
      opacity: 1, 
      y: 0, 
      scale: 1.01, // 살짝 확대되며 강조
      filter: "blur(0px)" // 블러 해제
    },
    transition: { 
      duration: 0.8, 
      delay: 0.5, 
      ease: EASING.materialize 
    }
  },

  // 4단계: "Navigation Entrance" - 네비게이션 최종 등장 (1.4초 지연)
  // 모든 콘텐츠가 로드된 후 네비게이션이 부드럽게 나타남
  navigationEntrance: {
    initial: { 
      opacity: 0, 
      x: -20, 
      scale: 0.95 
    },
    animate: { 
      opacity: 1, 
      x: 0, 
      scale: 1 
    },
    transition: { 
      duration: 0.4, 
      delay: 1.4, // 콘텐츠 완전히 로드 후
      ease: EASING.smooth 
    }
  }
} as const;

/**
 * Mac Window Traffic Light 순차 애니메이션
 * 빨강 → 노랑 → 초록 순서로 등장
 */
export const MAC_TRAFFIC_LIGHT_CONFIG = {
  red: {
    initial: { scale: 0, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    transition: { 
      delay: 0.7, // 콘텐츠 등장 후
      duration: 0.2, 
      ease: EASING.smooth,
      type: "spring",
      stiffness: 400,
      damping: 25
    }
  },
  yellow: {
    initial: { scale: 0, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    transition: { 
      delay: 0.8, 
      duration: 0.2, 
      ease: EASING.smooth,
      type: "spring",
      stiffness: 400,
      damping: 25
    }
  },
  green: {
    initial: { scale: 0, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    transition: { 
      delay: 0.9, 
      duration: 0.2, 
      ease: EASING.smooth,
      type: "spring",
      stiffness: 400,
      damping: 25
    }
  }
} as const;

/**
 * Tab 전환 애니메이션
 * Preview ↔ Raw 탭 간 부드러운 크로스페이드
 */
export const TAB_TRANSITION_CONFIG = {
  // Tab 컨텐츠 진입
  enter: {
    initial: { 
      opacity: 0, 
      x: 10, // 살짝 오른쪽에서 등장
      filter: "blur(1px)"
    },
    animate: { 
      opacity: 1, 
      x: 0,
      filter: "blur(0px)"
    },
    transition: { 
      duration: 0.3, 
      ease: EASING.smooth 
    }
  },
  
  // Tab 컨텐츠 퇴장
  exit: {
    opacity: 0, 
    x: -10, // 살짝 왼쪽으로 퇴장
    filter: "blur(1px)",
    transition: { 
      duration: 0.2, 
      ease: EASING.smooth 
    }
  }
} as const;

/**
 * Back Button 호버 애니메이션
 * 뒤로 가기 버튼의 미묘한 피드백
 */
export const BACK_BUTTON_CONFIG = {
  hover: {
    x: -2, // 살짝 왼쪽으로 이동
    transition: {
      duration: 0.2,
      ease: EASING.smooth
    }
  },
  tap: {
    scale: 0.95,
    transition: {
      duration: 0.1,
      ease: EASING.smooth
    }
  }
} as const;

/**
 * Loading State 애니메이션
 * 상세 페이지 로딩 중 스피너 효과
 */
export const LOADING_SPINNER_CONFIG = {
  animate: {
    rotate: 360
  },
  transition: {
    duration: 1,
    repeat: Infinity,
    ease: "linear"
  }
} as const;

/**
 * Error State 애니메이션
 * 에러 발생 시 부드러운 등장
 */
export const ERROR_STATE_CONFIG = {
  initial: { 
    opacity: 0, 
    y: 20, 
    scale: 0.95 
  },
  animate: { 
    opacity: 1, 
    y: 0, 
    scale: 1 
  },
  transition: { 
    duration: 0.5, 
    ease: EASING.gentle 
  }
} as const;

/**
 * Action Button 호버 애니메이션
 * Edit, Delete, Refresh 버튼들의 미묘한 피드백
 */
export const ACTION_BUTTON_CONFIG = {
  whileHover: {
    y: -1, // 살짝 위로 이동
    scale: 1.02,
    transition: {
      duration: 0.2,
      ease: EASING.smooth
    }
  },
  whileTap: {
    scale: 0.98,
    transition: {
      duration: 0.1,
      ease: EASING.smooth
    }
  }
} as const;

/**
 * Responsive Animation Settings
 * 모바일에서는 애니메이션 단순화
 */
export const getResponsiveAnimationConfig = (isMobile: boolean) => ({
  // 모바일에서는 duration을 50% 단축하고 복잡한 효과 제거
  pageEntry: {
    ...KNOWLEDGE_REVELATION_CONFIG.pageEntry,
    transition: {
      ...KNOWLEDGE_REVELATION_CONFIG.pageEntry.transition,
      duration: isMobile ? 0.3 : 0.5
    },
    initial: isMobile 
      ? { opacity: 0, scale: 0.98 } // 모바일에서는 rotateX 제거
      : KNOWLEDGE_REVELATION_CONFIG.pageEntry.initial
  },
  
  headerUnfold: {
    ...KNOWLEDGE_REVELATION_CONFIG.headerUnfold,
    transition: {
      ...KNOWLEDGE_REVELATION_CONFIG.headerUnfold.transition,
      duration: isMobile ? 0.4 : 0.7
    },
    initial: isMobile
      ? { opacity: 0, y: -20 } // 모바일에서는 clipPath 제거  
      : KNOWLEDGE_REVELATION_CONFIG.headerUnfold.initial
  },
  
  contentMaterialize: {
    ...KNOWLEDGE_REVELATION_CONFIG.contentMaterialize,
    transition: {
      ...KNOWLEDGE_REVELATION_CONFIG.contentMaterialize.transition,
      duration: isMobile ? 0.5 : 0.8
    },
    initial: isMobile
      ? { opacity: 0, y: 30 } // 모바일에서는 blur와 scale 제거
      : KNOWLEDGE_REVELATION_CONFIG.contentMaterialize.initial
  },

  navigationEntrance: {
    ...KNOWLEDGE_REVELATION_CONFIG.navigationEntrance,
    transition: {
      ...KNOWLEDGE_REVELATION_CONFIG.navigationEntrance.transition,
      duration: isMobile ? 0.3 : 0.4,
      delay: isMobile ? 1.0 : 1.4 // 모바일에서는 더 빠르게
    }
  }
});

/**
 * Accessibility: Reduced Motion 지원
 * prefers-reduced-motion: reduce 설정 시 애니메이션 최소화
 */
export const getAccessibleAnimationConfig = (prefersReducedMotion: boolean) => {
  if (prefersReducedMotion) {
    return {
      pageEntry: {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.2 }
      },
      headerUnfold: {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.2, delay: 0.1 }
      },
      contentMaterialize: {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.2, delay: 0.2 }
      },
      navigationEntrance: {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.2, delay: 0.3 } // 접근성 모드에서도 마지막에 등장
      }
    };
  }
  
  return KNOWLEDGE_REVELATION_CONFIG;
};

// All configurations are already exported individually above