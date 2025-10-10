import React, { useState, useEffect, useRef } from "react";

type TypingVariant = "default" | "large" | "small" | "heading";

interface HighlightConfig {
  pattern: string;
  color: string;
  className?: string;
}

interface TypingEffectProps {
  texts: string[];
  typingSpeed?: number;
  deleteSpeed?: number;
  cursorColor?: string;
  textColor?: string;
  variant?: TypingVariant;
  textAlign?: "left" | "center" | "right";
  fontFamily?: string;
  fontWeight?: string;
  fontSize?: {
    small?: string;
    default?: string;
    large?: string;
    heading?: string;
  };
  startDelay?: number;
  highlights?: HighlightConfig[];
}

const TypingEffect: React.FC<TypingEffectProps> = ({
  texts = [],
  typingSpeed = 100,
  deleteSpeed = 50,
  cursorColor = "#22c55e",
  textColor = "inherit",
  variant = "default",
  textAlign = "left",
  fontFamily = "inherit",
  fontWeight = "bold",
  fontSize = {
    small: "0.875rem",
    default: "1rem",
    large: "1.25rem",
    heading: "2rem",
  },
  startDelay = 1000,
  highlights = [],
}) => {
  const [currentText, setCurrentText] = useState("");
  const [currentSentenceIndex, setCurrentSentenceIndex] = useState(0);
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [isTyping, setIsTyping] = useState(true);
  const [isStarted, setIsStarted] = useState(false);
  const [isInView, setIsInView] = useState(false);
  
  const elementRef = useRef<HTMLDivElement>(null);

  // Intersection Observer를 사용하여 뷰포트 진입 감지
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isStarted) {
          setIsInView(true);
        }
      },
      {
        threshold: 0.1,
      }
    );

    if (elementRef.current) {
      observer.observe(elementRef.current);
    }

    return () => {
      if (elementRef.current) {
        observer.unobserve(elementRef.current);
      }
    };
  }, [isStarted]);

  // 뷰포트 진입 후 시작 지연
  useEffect(() => {
    if (isInView && !isStarted) {
      const timer = setTimeout(() => {
        setIsStarted(true);
      }, startDelay);

      return () => clearTimeout(timer);
    }
  }, [isInView, isStarted, startDelay]);

  // 타이핑 로직
  useEffect(() => {
    if (!isStarted || texts.length === 0) return;

    const currentSentence = texts[currentSentenceIndex];
    
    let timer: NodeJS.Timeout;

    if (isTyping) {
      // 타이핑 중
      if (currentCharIndex < currentSentence.length) {
        timer = setTimeout(() => {
          setCurrentText(currentSentence.slice(0, currentCharIndex + 1));
          setCurrentCharIndex(currentCharIndex + 1);
        }, typingSpeed);
      } else {
        // 타이핑 완료, 잠시 대기 후 삭제 시작
        timer = setTimeout(() => {
          setIsTyping(false);
        }, 1500);
      }
    } else {
      // 삭제 중
      if (currentCharIndex > 0) {
        timer = setTimeout(() => {
          setCurrentText(currentSentence.slice(0, currentCharIndex - 1));
          setCurrentCharIndex(currentCharIndex - 1);
        }, deleteSpeed);
      } else {
        // 삭제 완료, 다음 문장으로 이동
        timer = setTimeout(() => {
          setCurrentSentenceIndex((currentSentenceIndex + 1) % texts.length);
          setIsTyping(true);
        }, 500);
      }
    }

    return () => clearTimeout(timer);
  }, [
    isStarted,
    currentCharIndex,
    currentSentenceIndex,
    isTyping,
    texts,
    typingSpeed,
    deleteSpeed,
  ]);

  // 텍스트 하이라이트 적용
  const applyHighlights = (text: string): React.ReactNode => {
    if (highlights.length === 0) {
      return text;
    }

    // 1단계: 모든 패턴과 매칭되는 구간들을 찾아서 정렬
    const matches: Array<{
      start: number;
      end: number;
      text: string;
      color: string;
      className?: string;
    }> = [];

    highlights.forEach((highlight) => {
      const regex = new RegExp(highlight.pattern, 'gi');
      let match;
      while ((match = regex.exec(text)) !== null) {
        matches.push({
          start: match.index,
          end: match.index + match[0].length,
          text: match[0],
          color: highlight.color,
          className: highlight.className,
        });
      }
    });

    // 시작 위치로 정렬
    matches.sort((a, b) => a.start - b.start);

    // 2단계: 겹치는 구간 제거 (먼저 나오는 패턴 우선)
    const filteredMatches: Array<{
      start: number;
      end: number;
      text: string;
      color: string;
      className?: string;
    }> = [];
    for (const match of matches) {
      const hasOverlap = filteredMatches.some(
        (existing) =>
          (match.start >= existing.start && match.start < existing.end) ||
          (match.end > existing.start && match.end <= existing.end)
      );
      if (!hasOverlap) {
        filteredMatches.push(match);
      }
    }

    // 3단계: 매칭이 없으면 원본 텍스트 반환
    if (filteredMatches.length === 0) {
      return text;
    }

    // 4단계: React 요소로 변환
    const result: React.ReactNode[] = [];
    let lastIndex = 0;

    filteredMatches.forEach((match, index) => {
      // 이전 매칭 이후의 일반 텍스트 추가
      if (match.start > lastIndex) {
        result.push(text.substring(lastIndex, match.start));
      }

      // 하이라이트된 텍스트 추가
      result.push(
        <span
          key={`highlight-${index}`}
          style={{ color: match.color }}
          className={match.className}
        >
          {match.text}
        </span>
      );

      lastIndex = match.end;
    });

    // 마지막 매칭 이후의 일반 텍스트 추가
    if (lastIndex < text.length) {
      result.push(text.substring(lastIndex));
    }

    return result.filter(Boolean);
  };

  // 스타일 계산
  const getTextStyle = () => {
    return {
      color: textColor,
      textAlign: textAlign as any,
      fontFamily: fontFamily,
      fontWeight: fontWeight,
      fontSize: fontSize[variant] || fontSize.default,
    };
  };

  return (
    <div
      ref={elementRef}
      className="relative inline-block w-full"
      style={getTextStyle()}
    >
      <span className="inline-block">
        {applyHighlights(currentText)}
        <span
          className="inline-block animate-pulse ml-1"
          style={{
            color: cursorColor,
            animation: "cursor-blink 1s infinite",
            verticalAlign: "text-top",
            lineHeight: "1",
            height: "1em",
            display: "inline-flex",
            alignItems: "flex-start",
          }}
        >
          |
        </span>
      </span>
      <style>{`
        @keyframes cursor-blink {
          0%, 50% { opacity: 1; }
          51%, 100% { opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default TypingEffect;