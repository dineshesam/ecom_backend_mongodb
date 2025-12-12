// mongoSeed.js
import dotenv from "dotenv";
import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";

// Models
import User from "./src/models/User.js";
import Product from "./src/models/Product.js";
import Address from "./src/models/Address.js";
import Order from "./src/models/Order.js";

dotenv.config();

// Load JSON helper
function loadJSON(filename) {
  const p = path.join("src", "data", filename);
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

async function seed() {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected!");

    // Load old JSON files
    const productsJSON = loadJSON("products.json");
    const usersJSON = loadJSON("users.json");
    const addressJSON = loadJSON("address.json");
    const ordersJSON = loadJSON("orders.json");

    console.log("Seeding Products...");
    const productIdMap = {}; // oldId → new ObjectId

    for (const p of productsJSON) {
      const doc = {
        title: p.name,
        description: p.description ?? "",
        price: Number(p.price),
        stock: p.stock ?? 0,
        category: p.category ?? "",
        brand: "",
        active: p.active ?? true,
        images: p.images && p.images.length ? p.images : [p.image],
      };

      const saved = await Product.findOneAndUpdate(
        { title: doc.title },
        { $set: doc },
        { upsert: true, new: true }
      );

      productIdMap[p.id] = saved._id;
    }

    console.log("Seeding Users...");
    const userIdMap = {};

    for (const u of usersJSON) {
      const hashed = await bcrypt.hash(
        u.password ?? u.passwordHash ?? "123456",
        10
      );

      const userDoc = {
        name: u.name,
        email: u.email,
        passwordHash: hashed,
        phone: u.phoneNo ?? "",
      };

      const savedUser = await User.findOneAndUpdate(
        { email: u.email },
        { $set: userDoc },
        { upsert: true, new: true }
      );

      userIdMap[u.id] = savedUser._id;
    }

    console.log("Seeding Addresses...");

    for (const a of addressJSON) {
      await Address.findOneAndUpdate(
        { fullName: a.name },
        {
          $set: {
            user: userIdMap[a.userId] ?? null,
            fullName: a.name,
            phone: a.phoneNo,
            addressLine1: a.buildingName,
            addressLine2: `${a.area}, ${a.location}`,
            city: a.city,
            state: a.state,
            zip: a.pincode,
            country: "India",
          },
        },
        { upsert: true }
      );
    }

    console.log("Seeding Orders...");

    for (const o of ordersJSON) {
      const orderItems = o.items.map((i) => ({
        product: productIdMap[i.productId],
        title: i.name,
        qty: i.qty,
        price: Number(i.price),
      }));

      const addr = o.address;

      const shippingAddress = {
        fullName: addr.name,
        phone: addr.phoneNo,
        addressLine1: addr.buildingName,
        addressLine2: `${addr.area}, ${addr.location}`,
        city: addr.city,
        state: addr.state,
        zip: addr.pincode,
        country: "India",
      };

      await Order.create({
        user: userIdMap[o.userId] ?? null,
        items: orderItems,
        total: o.total,
        status: o.status ?? "pending",
        shippingAddress,
        payment: o.payment,
      });
    }

    console.log("✅ Seeding Complete!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Seed Error:", err);
    process.exit(1);
  }
}

seed();
