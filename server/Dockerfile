FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY prisma ./prisma/
COPY dist ./dist/
COPY package.json ./

RUN npx prisma generate

EXPOSE 8050

CMD ["node", "dist/index.js"]