FROM node:24-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY --chown=node:node . .

ENV PORT=3000
EXPOSE 3000
USER node

CMD ["npm", "start"]
