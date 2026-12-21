FROM oven/bun:1-alpine
WORKDIR /app
COPY packages/webhook-relay/package.json ./package.json
COPY packages/webhook-relay/tsconfig.json ./tsconfig.json
COPY packages/webhook-relay/src ./src
ENV PORT=8090
EXPOSE 8090
USER bun
CMD ["bun", "src/index.ts"]
