# creado: 2026.mayo.06
# Igualado al patrón de sbo9v2
# Multi-stage: base -> development -> builder -> production
#=================================================================
# Etapa base: dependencias comunes
#=================================================================
FROM node:20-alpine AS base
ENV TZ=America/Santiago
RUN apk add --no-cache tzdata nginx openssl curl && \
    rm -rf /var/cache/apk/*
WORKDIR /usr/src

#=================================================================
# Etapa desarrollo: con devDependencies para debug/testing
#=================================================================
FROM base AS development
ENV NODE_ENV=development
ENV NUXT_HOST=0.0.0.0
ENV NUXT_PORT=3000
ENV NITRO_PORT=3000
WORKDIR /usr/src/app
COPY package*.json ./
COPY . .
COPY .env.dev .env
COPY docker/nginx.conf /etc/nginx/nginx.conf
COPY docker/docker-entrypoint.sh /docker-entrypoint.sh
COPY docker/certs /etc/nginx/certs
RUN chmod +x /docker-entrypoint.sh && \
    mkdir -p /etc/nginx/certs && \
    chown -R node:node /etc/nginx/certs
EXPOSE 80 443 24678
ENTRYPOINT ["sh", "/docker-entrypoint.sh"]
CMD ["dev"]

#=================================================================
# Etapa builder: production ONLY - sin devDependencies
#=================================================================
FROM base AS builder
ENV NODE_ENV=production
ENV GENERATE_SOURCEMAP=false
COPY package*.json ./app/
WORKDIR /usr/src/app
# Install ONLY production dependencies (no vitest, playwright, eslint, etc)
RUN npm install --omit=dev --omit=optional
COPY . .
# Build - produce optimized output
RUN npm run build

#=================================================================
# Etapa final: producción - lean image
#=================================================================
FROM base AS production
ENV NODE_ENV=production
ENV NUXT_HOST=0.0.0.0
ENV NUXT_PORT=3000
ENV NITRO_PORT=3000
WORKDIR /usr/src
# Copy only production artifacts
COPY --from=builder /usr/src/app/.output .output
COPY --from=builder /usr/src/app/package.json .
# Create minimal node_modules: only production dependencies
RUN npm install --omit=dev --omit=optional --production
# Copy env and nginx
COPY .env.prod .env
COPY docker/nginx.conf /etc/nginx/nginx.conf
COPY docker/docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh && \
    mkdir -p /etc/nginx/certs && \
    chown -R node:node /etc/nginx/certs
EXPOSE 80 443
ENTRYPOINT ["sh", "/docker-entrypoint.sh"]
CMD ["prod"]