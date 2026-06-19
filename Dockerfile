FROM node:alpine
WORKDIR /app
COPY . /app
RUN npm install && \
    npm run migrate

CMD ["npm", "run", "bot"]
