FROM node:22-bookworm AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm install -g npm@11.6.2 && npm ci
COPY . .
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
COPY --from=build /src/.output ./.output
ENV HOST=0.0.0.0
ENV PORT=3000
ENV NUXT_API_INTERNAL=http://api:8080
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
