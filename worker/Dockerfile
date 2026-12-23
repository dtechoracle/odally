FROM node:20-bookworm-slim

WORKDIR /app

# Install dependencies first for Docker layer caching
COPY package.json package-lock.json ./
RUN npm ci

# Install Playwright Chromium & system dependencies, plus Chrome on amd64 if supported
RUN npx playwright install --with-deps chromium \
 && (npx playwright install --with-deps chrome || true)

# Copy source and build TypeScript -> dist/
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["npm", "start"]
