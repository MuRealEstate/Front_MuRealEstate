# Front de MU Real Estate para producción.
# 1) Node compila la app de Vue.  2) Caddy sirve los archivos, pide el certificado HTTPS
#    (Let's Encrypt, gratis y automático) y reenvía /api y /archivos al contenedor de la API.

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# En producción el front y la API comparten dominio: la API se llama con ruta relativa.
ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=$VITE_API_URL
RUN node blog-build.mjs && npm run build

FROM caddy:2.10-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
