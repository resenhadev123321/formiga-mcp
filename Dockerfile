FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY server.js cloud.js ./
COPY src ./src
COPY public ./public
ENV NODE_ENV=production STORE=postgres PORT=8080 FORMIGA_HOME=/home/node/.formiga-mcp
RUN install -d -m 0700 -o node -g node /home/node/.formiga-mcp
USER node
EXPOSE 8080
CMD ["node","cloud.js"]
