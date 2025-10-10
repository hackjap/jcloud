import React from 'react';
import { motion } from 'framer-motion';

// 깔끔한 회색 Shimmer 애니메이션 컴포넌트
const ShimmerBox = ({ className = "" }: { className?: string }) => (
  <motion.div 
    className={`bg-gradient-to-r from-gray-200/70 via-gray-100/50 to-gray-200/70 bg-[length:200%_100%] rounded-lg ${className}`}
    animate={{
      backgroundPosition: ["200% 0", "-200% 0"]
    }}
    transition={{
      duration: 1.8,
      ease: "linear",
      repeat: Infinity,
    }}
  />
);



// 카드 뷰용 스켈레톤 (애니메이션은 상위 컨테이너에서 처리)
export const ContextCardSkeleton = () => (
  <div className="group relative bg-gradient-to-br from-white to-gray-50/50 border-2 border-gray-200/60 rounded-2xl p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] backdrop-blur-sm"
  >
    {/* Inner glow effect */}
    <div className="absolute -inset-1 bg-gradient-to-r from-gray-200/10 to-gray-300/10 rounded-2xl opacity-30" />
    
    <div className="relative flex flex-col h-full">

      {/* Header */}
      <div className="flex items-start gap-3 mb-3">
        <div className="flex-shrink-0">
          <ShimmerBox className="w-12 h-12 rounded-xl" />
        </div>
        <div className="flex-1 min-w-0">
          <ShimmerBox className="h-5 w-3/4 mb-1" />
          <ShimmerBox className="h-4 w-full" />
          <ShimmerBox className="h-4 w-2/3" />
        </div>
        
        {/* Action Buttons - positioned to overlap bottom border with subtle slide-up effect */}
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 translate-y-6 opacity-0">
          <div className="bg-white/95 backdrop-blur-sm rounded-xl shadow-lg border border-gray-200/50 p-1.5">
            <div className="flex items-center gap-1.5">
              <ShimmerBox className="w-8 h-8 rounded-md" />
              <ShimmerBox className="w-8 h-8 rounded-md" />
            </div>
          </div>
        </div>
      </div>

      {/* Metadata - flexible space */}
      <div className="flex-1 space-y-2">
        {/* Type and Size */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <ShimmerBox className="w-4 h-4 rounded" />
            <ShimmerBox className="h-6 w-20 rounded-full" />
          </div>
          <div className="flex items-center gap-2">
            <ShimmerBox className="w-4 h-4 rounded" />
            <ShimmerBox className="h-4 w-16" />
          </div>
        </div>

        {/* Tags - right aligned */}
        <div className="flex flex-wrap gap-1 justify-end">
          <ShimmerBox className="h-6 w-16 rounded-full" />
          <ShimmerBox className="h-6 w-20 rounded-full" />
          <ShimmerBox className="h-6 w-12 rounded-full" />
        </div>
      </div>

      {/* Footer - always at bottom */}
      <div className="flex items-center justify-between pt-3 mt-2 border-t border-gray-100">
        <div className="flex items-center gap-2 text-xs">
          <ShimmerBox className="w-3 h-3 rounded" />
          <ShimmerBox className="h-3 w-20" />
        </div>
        <div className="flex items-center gap-2">
          <ShimmerBox className="h-6 w-12 rounded-full" />
          <ShimmerBox className="h-6 w-8 rounded-full" />
        </div>
      </div>
    </div>
  </div>
);

// 테이블 뷰용 스켈레톤 행
export const ContextTableRowSkeleton = () => (
  <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-gray-100 bg-white">
    <div className="col-span-3 flex items-center gap-3">
      <ShimmerBox className="w-10 h-10 rounded-lg flex-shrink-0" />
      <div className="min-w-0 flex-1">
        <ShimmerBox className="h-5 w-4/5 mb-1" />
        <ShimmerBox className="h-4 w-full" />
      </div>
    </div>
    <div className="col-span-2 hidden md:flex items-center">
      <ShimmerBox className="h-6 w-20 rounded-full" />
    </div>
    <div className="col-span-2 hidden sm:flex items-center">
      <ShimmerBox className="h-4 w-24" />
    </div>
    <div className="col-span-1 hidden lg:flex items-center">
      <ShimmerBox className="h-6 w-12 rounded-full" />
    </div>
    <div className="col-span-2 hidden lg:flex items-center">
      <div className="flex flex-wrap gap-1">
        <ShimmerBox className="h-5 w-12 rounded-full" />
        <ShimmerBox className="h-5 w-16 rounded-full" />
      </div>
    </div>
    <div className="col-span-2 lg:col-span-2 flex items-center justify-between">
      <div className="flex flex-col">
        <ShimmerBox className="h-4 w-16 mb-1" />
        <div className="flex items-center gap-1 mt-1 lg:hidden">
          <ShimmerBox className="h-4 w-10 rounded-full" />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <ShimmerBox className="w-8 h-8 rounded-md" />
        <ShimmerBox className="w-8 h-8 rounded-md" />
      </div>
    </div>
  </div>
);

// 카드 그리드용 스켈레톤 컨테이너 (단순한 애니메이션)
export const ContextCardGridSkeleton = ({ count = 6 }: { count?: number }) => (
  <motion.div
    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    initial="hidden"
    animate="visible"
    variants={{
      hidden: { opacity: 0 },
      visible: {
        opacity: 1,
        transition: {
          duration: 0.3,
          staggerChildren: 0.03,
          delayChildren: 0.05
        }
      }
    }}
  >
    {Array.from({ length: count }, (_, index) => (
      <motion.div
        key={index}
        variants={{
          hidden: {
            opacity: 0
          },
          visible: {
            opacity: 1,
            transition: {
              duration: 0.3,
              ease: [0.23, 1, 0.32, 1]
            }
          }
        }}
      >
        <ContextCardSkeleton />
      </motion.div>
    ))}
  </motion.div>
);

// 테이블용 스켈레톤 컨테이너
export const ContextTableSkeleton = ({ count = 6 }: { count?: number }) => (
  <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
    {/* Table Header */}
    <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-gray-200 bg-gray-50/60">
      <div className="col-span-3">
        <div className="flex items-center gap-2">
          <ShimmerBox className="w-4 h-4 rounded" />
          <ShimmerBox className="h-4 w-12" />
        </div>
      </div>
      <div className="col-span-2 hidden md:flex">
        <div className="flex items-center gap-2">
          <ShimmerBox className="w-4 h-4 rounded" />
          <ShimmerBox className="h-4 w-10" />
        </div>
      </div>
      <div className="col-span-2 hidden sm:flex">
        <div className="flex items-center gap-2">
          <ShimmerBox className="w-4 h-4 rounded" />
          <ShimmerBox className="h-4 w-8" />
        </div>
      </div>
      <div className="col-span-1 hidden lg:flex">
        <div className="flex items-center gap-2">
          <ShimmerBox className="w-4 h-4 rounded" />
          <ShimmerBox className="h-4 w-14" />
        </div>
      </div>
      <div className="col-span-2 hidden lg:flex">
        <ShimmerBox className="h-4 w-10" />
      </div>
      <div className="col-span-2 lg:col-span-2">
        <div className="flex items-center gap-2">
          <ShimmerBox className="w-4 h-4 rounded" />
          <ShimmerBox className="h-4 w-16" />
        </div>
      </div>
    </div>

    {/* Table Body */}
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            duration: 0.3,
            staggerChildren: 0.03,
          }
        }
      }}
    >
      {Array.from({ length: count }, (_, index) => (
        <motion.div
          key={index}
          variants={{
            hidden: { opacity: 0, y: 10 },
            visible: { 
              opacity: 1, 
              y: 0,
              transition: { duration: 0.3, ease: "easeOut" }
            }
          }}
        >
          <ContextTableRowSkeleton />
        </motion.div>
      ))}
    </motion.div>
  </div>
);

// 페이지네이션 스켈레톤
export const PaginationSkeleton = () => (
  <div className="flex items-center justify-between mt-4">
    <div className="flex items-center gap-3">
      <ShimmerBox className="w-8 h-8 rounded-lg" />
      <div>
        <ShimmerBox className="h-5 w-32 mb-1" />
        <ShimmerBox className="h-3 w-20" />
      </div>
    </div>
    
    <div className="flex items-center gap-2">
      <ShimmerBox className="h-9 w-20 rounded-lg" />
      <ShimmerBox className="h-9 w-16 rounded-lg" />
      <ShimmerBox className="h-9 w-16 rounded-lg" />
    </div>
  </div>
);

// 컴팩트한 스켈레톤 (헤더용)
export const CompactSkeleton = () => (
  <div className="flex items-center gap-2">
    <ShimmerBox className="w-5 h-5 rounded" />
    <ShimmerBox className="h-4 w-24" />
  </div>
);

// 헤더 필터 섹션 스켈레톤
export const HeaderFiltersSkeleton = () => (
  <div className="flex items-center gap-2">
    {/* Project Filter Skeleton */}
    <div className="flex items-center gap-2 h-8 px-3 border border-gray-300 rounded bg-white">
      <ShimmerBox className="w-4 h-4 rounded" />
      <ShimmerBox className="h-3 w-20" />
      <ShimmerBox className="w-3 h-3 rounded" />
    </div>
    
    {/* Tags Filter Skeleton */}
    <div className="flex items-center gap-2 h-8 px-3 border border-gray-300 rounded bg-white">
      <ShimmerBox className="w-4 h-4 rounded" />
      <ShimmerBox className="h-3 w-12" />
      <ShimmerBox className="w-3 h-3 rounded" />
    </div>
    
    {/* Sort Filter Skeleton */}
    <div className="flex items-center gap-2 h-8 px-3 border border-gray-300 rounded bg-white">
      <ShimmerBox className="w-4 h-4 rounded" />
      <ShimmerBox className="h-3 w-16" />
    </div>
    
    {/* View Mode Toggle Skeleton */}
    <div className="flex items-center bg-gray-100 rounded-lg p-1">
      <div className="h-6 px-2 bg-white shadow-sm rounded">
        <ShimmerBox className="w-3 h-3" />
      </div>
      <div className="h-6 px-2">
        <ShimmerBox className="w-3 h-3" />
      </div>
    </div>
  </div>
);
