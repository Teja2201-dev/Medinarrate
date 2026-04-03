FROM node:20-alpine

WORKDIR /app

# Copy package info and install dependencies
COPY package*.json ./
RUN npm install

# Copy application files
COPY . .

# Expose port for Vite development server
EXPOSE 5173

# Run the dev server
CMD ["npm", "run", "dev", "--", "--host"]
