module.exports = {
    apps: [{
      name: 'coraffle-be',
      script: './dist/server.js',
      env: {
        NODE_ENV: 'production',
        ACCESS_TOKEN_SECRET: 'LXqUb0beXLxm',
        REFRESH_TOKEN_SECRET: 'dsQ3!as8TASAwawQNlX',
        DATABASE_URL: 'postgresql://canko:SAN26rak!@localhost:5432/tixly',
        CLOUDINARY_CLOUD_NAME: 'dgmqsfe5v',
        CLOUDINARY_API_KEY: '147888355984578',
        CLOUDINARY_API_SECRET: '4lXqVFFPztg94XgZgtmxwnHRQT8',
        GIFT_CARD_ENCRYPTION_KEY: 'a7f3c9e2b1d4f6a8c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3f5a7c9'
      }
    }]
  }