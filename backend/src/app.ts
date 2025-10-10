
import express, { Application, Request, Response } from 'express';
import productRoutes from './routes/product.routes';
import categoryRoutes from './routes/category.routes';

const app: Application = express();
const port = 3000;

app.use(express.json());

app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);

app.get('/', (req: Request, res: Response) => {
  res.send('Hello World!');
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
