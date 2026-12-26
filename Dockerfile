FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG RELEASE_SHA=local
ARG RAILWAY_GIT_COMMIT_SHA
RUN npm test && npm run build:app

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8080 DATA_DIR=/data/forma
COPY --from=build /app/out ./out
COPY --from=build /app/standalone/*.mjs ./standalone/
COPY --from=build /app/app/*.mjs /app/app/coach-core.ts ./app/
EXPOSE 8080
CMD ["node","standalone/start.mjs"]
