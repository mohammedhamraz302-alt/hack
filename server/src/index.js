import 'dotenv/config';
import { createApp } from './app.js';

const port = Number(process.env.PORT || 4000);
createApp().listen(port, (err) => {
  if (err) {
    console.error('Failed to start BODYVERSE API:', err.message);
    process.exit(1);
  }
  console.log(`BODYVERSE API listening on http://localhost:${port}`);
});
