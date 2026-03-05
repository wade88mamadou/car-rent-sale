# Build
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json vite.config.js index.html /app/
COPY src /app/src
RUN npm install && npm run build

# Serve
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
