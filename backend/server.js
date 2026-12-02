const path = require('path');

if (process.env.NODE_ENV !== 'production') {
  require('dotenv').config({ path: path.join(__dirname, '.env') });
}

const app = require('./app');
const connectDatabase = require('./db/Database');

process.on('uncaughtException', (err) => {
  console.error(`Uncaught exception: ${err.message}`);
  process.exit(1);
});

const port = Number(process.env.PORT) || 8000;
const host = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
if (!process.env.DB_URL) throw new Error('DB_URL is required.');
if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required.');

let server;
connectDatabase()
  .then(() => {
    server = app.listen(port, host, () => {
      console.log(`Server is listening on port ${port}`);
    });
  })
  .catch((err) => {
    console.error(`Unable to connect to MongoDB: ${err.message}`);
    process.exit(1);
  });

process.on('unhandledRejection', (err) => {
  console.error(`Unhandled rejection: ${err.message}`);
  if (!server) return process.exit(1);
  server.close(() => process.exit(1));
});
