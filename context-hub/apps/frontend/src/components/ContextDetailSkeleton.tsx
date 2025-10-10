/**
 * Context Hub - Context Detail Page Skeleton Loading
 * 상세 페이지 로딩 중 표시할 스켈레톤 UI 컴포넌트
 */

import { motion } from 'framer-motion';
import { Skeleton } from './ui/skeleton';
import {
  KNOWLEDGE_REVELATION_CONFIG,
  getResponsiveAnimationConfig,
  getAccessibleAnimationConfig
} from '../config/detailPageAnimations';

interface ContextDetailSkeletonProps {
  isMobile?: boolean;
  prefersReducedMotion?: boolean;
}

export function ContextDetailSkeleton({ 
  isMobile = false, 
  prefersReducedMotion = false
}: ContextDetailSkeletonProps) {
  
  // 애니메이션 설정 선택
  const animationConfig = prefersReducedMotion 
    ? getAccessibleAnimationConfig(true)
    : isMobile 
      ? getResponsiveAnimationConfig(true)
      : KNOWLEDGE_REVELATION_CONFIG;

  return (
    <motion.div 
      className="min-h-screen bg-gray-50"
      {...animationConfig.pageEntry}
      exit={{ 
        opacity: 0, 
        scale: 0.98,
        transition: { duration: 0.3, ease: 'easeInOut' } 
      }}
    >
      {/* 스켈레톤 로딩에서는 Back Button 제거 - 실제 콘텐츠에서 마지막에 나타남 */}
      {/* Back Button 영역만큼의 상단 여백 추가 */}
      <div className="container mx-auto px-4 sm:px-6 py-4">
        {/* 빈 공간으로 Back Button 영역 높이만큼 여백 확보 */}
        <div className="h-10"> {/* Button 높이 + 여백 */}
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 pb-8 sm:pb-12 lg:pb-16">
        {/* Header Section Skeleton - 실제 구조와 정확히 매칭 */}
        <motion.div 
          className="mb-6"
          {...animationConfig.headerUnfold}
        >
          <div className="
            bg-gradient-to-br from-white via-gray-50/30 to-emerald-50/20
            rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8
            shadow-[0_4px_15px_rgba(0,0,0,0.04)]
            border border-gray-200/60
            backdrop-blur-sm
          ">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 lg:gap-8">
              {/* Left: Title and Description - 실제 구조와 동일 */}
              <div className="flex-1 space-y-2 sm:space-y-3">
                {/* Title Skeleton - text-2xl sm:text-3xl lg:text-4xl */}
                <Skeleton className="h-8 sm:h-10 lg:h-12 w-full max-w-md bg-gray-200/80" />
                
                {/* Description Skeleton - text-xs sm:text-sm */}
                <Skeleton className="h-3 sm:h-4 w-full max-w-2xl bg-gray-200/60" />
                
                {/* Project Mapping Badge with Token/Status - 실제 구조 반영 */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 lg:gap-6 mt-3 sm:mt-4">
                  {/* Important Badges */}
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    {/* Project Badge Skeleton */}
                    <Skeleton className="h-6 sm:h-7 w-20 sm:w-24 rounded-full bg-gray-200/70" />
                    
                    {/* Active Status Badge Skeleton */}
                    <Skeleton className="h-6 sm:h-7 w-16 sm:w-20 rounded-full bg-gray-200/70" />
                  </div>
                  
                  {/* Divider - Hidden on mobile */}
                  <div className="hidden sm:block h-6 w-px bg-gray-300/50"></div>
                  
                  {/* Secondary Info */}
                  <div className="flex flex-wrap items-center gap-3 sm:gap-4 lg:gap-6 text-xs sm:text-sm text-gray-600">
                    {/* Token Size Skeleton */}
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <div className="w-3 sm:w-4 h-3 sm:h-4 bg-gray-300/50 rounded"></div>
                      <Skeleton className="h-4 w-12 bg-gray-200/50" />
                      <Skeleton className="h-4 w-8 bg-gray-200/50" />
                    </div>
                    
                    {/* Updated Date Skeleton */}
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <div className="w-3 sm:w-4 h-3 sm:h-4 bg-gray-300/50 rounded"></div>
                      <Skeleton className="h-4 w-24 bg-gray-200/50" />
                    </div>
                    
                    {/* Tags Skeleton (optional) */}
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <div className="w-3 sm:w-4 h-3 sm:h-4 bg-gray-300/50 rounded"></div>
                      <Skeleton className="h-5 w-12 rounded bg-gray-200/50" />
                      <Skeleton className="h-5 w-8 rounded bg-gray-200/50" />
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Right: Actions - 실제 구조와 동일 */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 lg:flex-nowrap">
                {/* Update Button Skeleton */}
                <Skeleton className="h-8 sm:h-9 w-16 sm:w-20 rounded-lg bg-gray-200/80" />
                
                {/* Delete Button Skeleton */}
                <Skeleton className="h-8 sm:h-9 w-16 sm:w-18 rounded-lg bg-gray-200/80" />
                
                {/* Refresh Button Skeleton */}
                <Skeleton className="h-8 sm:h-9 w-16 sm:w-20 rounded-lg bg-gray-200/80" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Content Section Skeleton */}
        <motion.div 
          className="
            bg-gradient-to-br from-white via-gray-50/30 to-emerald-50/20
            rounded-xl sm:rounded-2xl
            shadow-[0_4px_15px_rgba(0,0,0,0.04)]
            border border-gray-200/60
            backdrop-blur-sm
            overflow-hidden
          "
          {...animationConfig.contentMaterialize}
        >
          {/* Mac Window Header with Traffic Lights Skeleton */}
          <div className="
            bg-gradient-to-r from-gray-100 via-gray-50 to-gray-100/80
            border-b border-gray-200/60 px-4 py-3
            flex items-center gap-2
          ">
            {/* Traffic Light Skeleton */}
            <div className="flex items-center gap-1.5">
              <motion.div
                className="w-3 h-3 rounded-full bg-red-400/60"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.7, duration: 0.2 }}
              />
              <motion.div
                className="w-3 h-3 rounded-full bg-yellow-400/60"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.8, duration: 0.2 }}
              />
              <motion.div
                className="w-3 h-3 rounded-full bg-green-400/60"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.9, duration: 0.2 }}
              />
            </div>
            
            {/* Tab Navigation Skeleton */}
            <div className="flex items-center gap-2 ml-4">
              <Skeleton className="h-6 w-16 rounded bg-gray-200/70" />
              <Skeleton className="h-6 w-12 rounded bg-gray-200/50" />
            </div>
          </div>

          {/* Content Area Skeleton */}
          <div className="p-4 sm:p-6 lg:p-8 space-y-4">
            {/* Content Lines Skeleton */}
            <div className="space-y-3">
              <Skeleton className="h-4 w-full bg-gray-200/80" />
              <Skeleton className="h-4 w-5/6 bg-gray-200/60" />
              <Skeleton className="h-4 w-4/5 bg-gray-200/80" />
              <Skeleton className="h-4 w-full bg-gray-200/60" />
              <Skeleton className="h-4 w-3/4 bg-gray-200/80" />
              <Skeleton className="h-4 w-5/6 bg-gray-200/60" />
            </div>
            
            {/* Code Block Skeleton (if needed) */}
            <div className="mt-6 space-y-2">
              <Skeleton className="h-32 w-full rounded-lg bg-gray-200/70" />
            </div>
            
            {/* Additional Content Skeleton */}
            <div className="mt-6 space-y-3">
              <Skeleton className="h-4 w-full bg-gray-200/60" />
              <Skeleton className="h-4 w-4/5 bg-gray-200/80" />
              <Skeleton className="h-4 w-3/4 bg-gray-200/60" />
              <Skeleton className="h-4 w-5/6 bg-gray-200/80" />
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}