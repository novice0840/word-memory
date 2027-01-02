# 저장소 루트에서 빌드한다: docker build -f apps/api/Dockerfile .
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
RUN npm ci --workspace=api --include-workspace-root=false --ignore-scripts
COPY apps/api apps/api
# TypeScript는 루트의 개발 의존성이라 잠금 파일과 같은 버전을 따로 받는다
RUN npx -y -p typescript@$(node -p "require('./package-lock.json').packages['node_modules/typescript'].version") tsc -p apps/api/tsconfig.build.json
RUN npm prune --workspace=api --omit=dev --ignore-scripts

FROM node:24-slim
WORKDIR /app/apps/api
ENV NODE_ENV=production
COPY --from=build /app/node_modules /app/node_modules
COPY --from=build /app/apps/api/package.json ./
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/apps/api/drizzle ./drizzle
USER node
# 배열 형식이어야 node가 종료 신호를 직접 받아 처리 중인 요청을 마친다
CMD ["node", "dist/main.js"]
