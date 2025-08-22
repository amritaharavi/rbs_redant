// project/src/config/config.ts

  const config = {
    mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/newdemo',
    port: process.env.PORT || 3000,
  };

  export default config;

