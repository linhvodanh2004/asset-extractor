FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/extraction-core/package.json packages/extraction-core/package.json
RUN npm ci
COPY tsconfig.json ./
COPY apps/api apps/api
COPY packages/shared packages/shared
COPY packages/extraction-core packages/extraction-core
RUN npm run build -w packages/shared && npm run build -w packages/extraction-core && npm run build -w apps/api

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/extraction-core/package.json packages/extraction-core/package.json
RUN npm ci --omit=dev -w apps/api -w packages/extraction-core -w packages/shared
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/packages/shared/dist ./packages/shared/dist
COPY --from=build /app/packages/extraction-core/dist ./packages/extraction-core/dist
USER node
EXPOSE 3000
CMD ["node", "apps/api/dist/server.js"]
