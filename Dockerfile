FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production
ENV HOSTED_BIND_ADDRESS=0.0.0.0 HOSTED_DATA_DIR=/home/node/.hosted-data
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY data/search-console.csv data/google-ads.csv data/conversions.csv ./data/
COPY context/marketing.md ./context/
COPY config ./config
COPY knowledge ./knowledge
COPY skills ./skills
COPY templates ./templates
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD node -e "require('node:http').get({host:'127.0.0.1',port:process.env.HOSTED_PORT||3000,path:'/readyz',headers:{Host:new URL(process.env.HOSTED_PUBLIC_URL).host}},r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"
CMD ["node","dist/hosted.js"]
