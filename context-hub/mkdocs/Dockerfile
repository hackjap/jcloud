# Multi-stage Dockerfile using official MkDocs Material image

# 1) Builder: use squidfunk/mkdocs-material to build the static site
FROM squidfunk/mkdocs-material:latest AS builder

WORKDIR /docs
COPY . /docs

# Build static site under /out/docs so it can be served at /docs without ingress rewrites
# Strict mode is useful in CI, but can be toggled via build-arg to avoid failing on warnings
ARG MKDOCS_STRICT=false
RUN if [ "$MKDOCS_STRICT" = "true" ]; then \
      mkdocs build --strict --site-dir /out/docs; \
    else \
      mkdocs build --site-dir /out/docs; \
    fi


# 2) Production runtime: serve static files via Nginx
# 3) Dev runtime (optional): live preview with mkdocs serve
FROM squidfunk/mkdocs-material:latest AS dev

WORKDIR /docs
COPY . /docs

EXPOSE 8000
# 프로덕션 환경에서 livereload 비활성화를 위해 --no-livereload 옵션 추가
CMD ["serve", "-a", "0.0.0.0:8000", "--no-livereload"]


# 4) Production runtime: serve static files via Nginx (DEFAULT)
FROM nginx:alpine AS prod

COPY --from=builder /out /usr/share/nginx/html

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]


