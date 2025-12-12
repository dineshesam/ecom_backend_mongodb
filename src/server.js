import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/product.routes.js';
import cartRoutes from './routes/cart.routes.js';
import orderRoutes from './routes/order.routes.js';
import addressRoutes from './routes/address.routes.js';
import wishlistRoutes from './routes/wishlist.routes.js';

dotenv.config();

const PORT = process.env.PORT || 4000;
const app = express();

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS || '*',
  credentials: true,
}));
app.use(express.json({limit: '10mb'}));
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());
app.use(morgan('dev'));

// routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/wishlist', wishlistRoutes);

app.get('/', (req, res) => res.json({ok: true, msg: 'Ecom backend migrated to MongoDB'}));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// connect to mongodb and start
async function start() {
  try {
    const uri = process.env.MONGODB_URI;
    if(!uri) throw new Error('MONGODB_URI not set in env');
    await mongoose.connect(uri, { });
    console.log('Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
