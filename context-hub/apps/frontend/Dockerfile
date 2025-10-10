# Build stage
FROM node:20-alpine AS builder

# yarn 활성화
RUN corepack enable

WORKDIR /app

# API URL 설정 (빌드 시 --build-arg로 변경 가능)
ARG VITE_API_BASE_URL=/api/v1
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

# 패키지 파일 복사 및 의존성 설치
COPY package.json ./
RUN npm install --legacy-peer-deps

# 소스 코드 복사 및 빌드
COPY . .
RUN npx vite build

# Production stage
FROM nginx:alpine AS production

# Copy custom nginx config for SPA routing
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built application from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose port
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]