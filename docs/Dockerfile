# Dockerfile
FROM node:18

# Create app directory
WORKDIR /usr/src/app

# Install app dependencies
COPY package*.json ./
RUN npm install

# Bundle app source
COPY . .

# Build TS code
RUN npm run build

# Expose your port (change if needed)
EXPOSE 3001

# Start the app
CMD ["npm", "start"]

