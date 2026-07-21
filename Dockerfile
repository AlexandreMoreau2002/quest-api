FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . ./
RUN npm run build

EXPOSE 3001

CMD ["sh", "-c", "if [ -x ./node_modules/.bin/prisma ] && [ -f ./prisma/schema.prisma ]; then npm exec prisma migrate deploy && npm exec prisma db seed; else echo 'Prisma is not configured; skipping migrations and seed.'; fi; exec node dist/main"]
