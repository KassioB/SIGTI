import app from './app.js';
import { logger } from './lib/logger.js';
import { isDemoEnabled, keepDemoDataFresh } from './services/demoData.js';

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Server started');
});

if (isDemoEnabled()) keepDemoDataFresh();
