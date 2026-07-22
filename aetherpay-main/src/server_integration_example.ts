import express from 'express';
import pspTestRouter from './routes/pspTest';
import aetherpayProxyRouter from './routes/aetherpayProxy';
import { transactionLogger } from './middleware/transactionLogger';
import { env } from './config/env';

const app = express();

// mount transaction logger early for transaction routes
app.use(transactionLogger);

// mount test route
app.use('/psp', pspTestRouter);

// mount aetherpay public proxy (this simulates your public Aetherpay endpoint)
app.use('/', aetherpayProxyRouter);

const port = env.PORT || 3001;
app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`Example server running on http://localhost:${port}`);
});

// NOTE: This is an example integration file. Import the same middleware/router
// into your actual app entrypoint (e.g., app.ts or index.ts) to wire behavior.
