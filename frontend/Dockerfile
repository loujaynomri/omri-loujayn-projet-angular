# ---------- Stage 1: build the Angular app with Node ----------
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json .npmrc ./
# "npm ci" uses the exact versions of package-lock.json; if there is no lock file yet, fall back to "npm install"
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund
COPY . .
RUN npx ng build --configuration production

# ---------- Stage 2: serve the built files with Nginx ----------
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html
EXPOSE 80
