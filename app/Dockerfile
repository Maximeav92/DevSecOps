FROM node:22-alpine AS dependencies

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --omit=dev && npm cache clean --force

FROM node:22-alpine AS runtime

WORKDIR /app

ARG APP_VERSION=1.0.0

LABEL org.opencontainers.image.title="taskboard-web" \
      org.opencontainers.image.version="${APP_VERSION}"

ENV NODE_ENV=production
ENV APP_PORT=3000
ENV APP_VERSION=${APP_VERSION}

COPY --from=dependencies --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node . .

RUN if [ "$APP_VERSION" = "1.1.0" ]; then node -e 'const fs=require("fs"); const p="public/index.html"; const h=fs.readFileSync(p,"utf8"); const re=/<body\b[^>]*>/i; if(!re.test(h)) throw new Error("Missing body"); fs.writeFileSync(p,h.replace(re,m=>m+"<div style=\"background:#2563eb;color:white;padding:12px;text-align:center;font-weight:bold\">TaskBoard - Version 1.1.0</div>"));'; fi

USER node

EXPOSE 3000

CMD ["npm", "start"]

