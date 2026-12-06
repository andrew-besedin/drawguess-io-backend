FROM node:24-alpine AS base

WORKDIR /app

FROM base AS deps

COPY package*.json ./
RUN npm ci --ignore-scripts

FROM deps AS check

COPY . .

FROM check AS prod-deps

RUN npm prune --omit=dev --ignore-scripts

FROM base AS runtime

ENV NODE_ENV=production

COPY --from=prod-deps /app/node_modules ./node_modules
COPY . .

EXPOSE 3000

CMD ["npm", "run", "start"]
