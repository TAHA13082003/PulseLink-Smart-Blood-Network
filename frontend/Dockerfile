FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG API_URL=http://api:8000
RUN API_URL=$API_URL npm run build
CMD ["npm", "start"]
