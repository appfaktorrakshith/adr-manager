# Build stage
FROM node:20.11.1-alpine3.19 AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

COPY tsconfig.json tsconfig.node.json vite.config.ts ./
COPY index.html ./
COPY public/ ./public/
COPY src/ ./src/

RUN npm run build

# Serve stage
FROM nginx:1.25.4-alpine AS runtime

ARG UID=1001
ARG GID=1001

RUN addgroup -g "${GID}" appgroup && \
    adduser -u "${UID}" -G appgroup -S appuser && \
    mkdir -p /usr/share/nginx/html && \
    chown -R appuser:appgroup /usr/share/nginx/html /var/cache/nginx /var/log/nginx /var/run && \
    touch /var/run/nginx.pid && chown appuser:appgroup /var/run/nginx.pid

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist/ /usr/share/nginx/html/
COPY docker/40-runtime-config.sh /docker-entrypoint.d/40-runtime-config.sh
RUN chmod +x /docker-entrypoint.d/40-runtime-config.sh

EXPOSE 6482

USER appuser
