FROM node:24-alpine
RUN apk add --no-cache ruby ruby-minitest
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev"]
