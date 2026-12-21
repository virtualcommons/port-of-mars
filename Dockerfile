# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS node-base
WORKDIR /code

FROM node-base AS client-deps
WORKDIR /code/client
COPY client/package.json client/package-lock.json client/.npmrc ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

FROM node-base AS server-deps
WORKDIR /code/server
COPY server/package.json server/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

FROM node-base AS server-runtime-deps
WORKDIR /code/server
COPY server/package.json server/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --no-audit --no-fund

FROM node-base AS postgres-tools
RUN apt-get update \
    && apt-get install -y --no-install-recommends postgresql-client-15 \
    && rm -rf /var/lib/apt/lists/*
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s \
    CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 2567) + '/status/', {signal: AbortSignal.timeout(3000)}).then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]

FROM client-deps AS client-build
COPY client/ ./
COPY shared/src/ /code/shared/src/
ARG NODE_ARG=production
ARG SHARED_RELEASE_VERSION
ARG SHARED_SENTRY_DSN
ARG SHARED_GA_TAG
RUN NODE_ENV="$NODE_ARG" npm run build && chmod -R a+rX dist

FROM server-deps AS server-build
COPY server/ ./
COPY shared/src/ /code/shared/src/
RUN npm run build \
    && cp tsconfig.json package.json lib/server/ \
    && cp -R fixtures lib/server/ \
    && chmod -R a+rX lib

FROM node-base AS client-dev
ARG APP_UID=1000
ARG APP_GID=1000
WORKDIR /code/client
RUN chown "$APP_UID:$APP_GID" /code/client
COPY --from=client-deps --chown=$APP_UID:$APP_GID /code/client/node_modules/ ./node_modules/
COPY --chown=$APP_UID:$APP_GID client/ ./
COPY --chown=$APP_UID:$APP_GID shared/src/ /code/shared/src/
COPY --chmod=644 .prettierrc /code/.prettierrc
ENV NODE_ENV=development HOME=/tmp
USER $APP_UID:$APP_GID
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s \
    CMD ["node", "-e", "fetch('http://127.0.0.1:8080/', {signal: AbortSignal.timeout(3000)}).then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "node_modules/vite/bin/vite.js"]

FROM postgres-tools AS server-dev
ARG APP_UID=1000
ARG APP_GID=1000
WORKDIR /code/server
RUN chown "$APP_UID:$APP_GID" /code/server
COPY --from=server-deps --chown=$APP_UID:$APP_GID /code/server/node_modules/ ./node_modules/
COPY --chown=$APP_UID:$APP_GID server/ ./
COPY --chown=$APP_UID:$APP_GID shared/src/ /code/shared/src/
COPY --chmod=644 .prettierrc /code/.prettierrc
ENV NODE_ENV=development HOME=/tmp
USER $APP_UID:$APP_GID
EXPOSE 2567
CMD ["node", "node_modules/ts-node-dev/lib/bin.js", "-r", "tsconfig-paths/register", "src/index.ts"]

FROM postgres-tools AS server-runtime
ARG APP_UID=1000
ARG APP_GID=1000
ARG NODE_ARG=production
WORKDIR /code/server
COPY --from=server-build /code/server/lib/ /code/
COPY --from=server-runtime-deps /code/server/node_modules/ ./node_modules/
COPY --from=client-build /code/client/dist/ ./static/
RUN chown "$APP_UID:$APP_GID" /code/server
ENV NODE_ENV=$NODE_ARG HOME=/tmp
USER $APP_UID:$APP_GID
EXPOSE 2567
CMD ["node", "-r", "tsconfig-paths/register", "src/index.js"]
