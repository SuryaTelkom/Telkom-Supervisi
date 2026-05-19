FROM node:16-alpine

WORKDIR /app

COPY pakage* .
RUN npm i

COPY . .

CMD ["npm", "run", "dev"]
