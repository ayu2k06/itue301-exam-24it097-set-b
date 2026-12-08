require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');

// Register the event listener ONCE at start-up
require('./listeners/reminderListener');

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not set. Copy .env.example to .env and fill it in.');
    }
    await connectDB(process.env.MONGO_URI);
    app.listen(PORT, () => {
      console.log(`[SERVER] MediSlot API running at http://localhost:${PORT}/api/v1`);
    });
  } catch (err) {
    console.error(`[SERVER] Failed to start: ${err.message}`);
    process.exit(1);
  }
}

// Log (do not swallow silently) anything that escaped a try/catch
process.on('unhandledRejection', (reason) => {
  console.error('[SERVER] Unhandled promise rejection:', reason);
});

start();
