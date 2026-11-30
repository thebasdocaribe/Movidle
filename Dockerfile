# CineBlitz — front (Vite) + API (Express) numa imagem só.

# 1) build do front
FROM node:20-slim AS web
WORKDIR /app/web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# 2) dependências da API (sem dev)
FROM node:20-slim AS api
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev

# 3) imagem final
FROM node:20-slim
ENV NODE_ENV=production PORT=8080
WORKDIR /app
COPY db/ ./db/
COPY server/ ./server/
COPY --from=api /app/server/node_modules ./server/node_modules
COPY --from=web /app/web/dist ./web/dist
EXPOSE 8080
CMD ["node", "server/src/index.js"]
