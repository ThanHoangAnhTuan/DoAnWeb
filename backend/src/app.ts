
import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import productRoutes from './routes/product.routes';
import categoryRoutes from './routes/category.routes';
import orderRoutes from './routes/order.routes';
import pool from './config/db';

const app: Application = express();
const port = process.env.PORT || 3000;

// CORS configuration
const corsOptions = {
  origin: process.env.CORS_ORIGIN || 'http://localhost:4200',
  credentials: true,
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));
app.use(express.json());

app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);

app.get('/', (req: Request, res: Response) => {
  res.send('Hello World!');
});

// Verify database connection before starting server
const startServer = async () => {
  try {
    // Test database connection
    await pool.query('SELECT NOW()');
    console.log('✓ Database connection established');

    app.listen(port, () => {
      console.log(`✓ Server is running on port ${port}`);
    });
  } catch (error) {
    console.error('✗ Failed to connect to database:', error);
    console.error('Server startup aborted');
    process.exit(1);
  }
};

startServer();
