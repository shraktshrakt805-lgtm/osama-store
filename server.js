
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const TelegramBot = require("node-telegram-bot-api");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const PORT = process.env.PORT || 3000;
const ADMIN_ID = String(process.env.ADMIN_ID || "");
const TOKEN = process.env.BOT_TOKEN;

const DATA_DIR = path.join(__dirname, "data");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR);
}

function load(file, fallback) {
  const filePath = path.join(DATA_DIR, file);

  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2));
  }

  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function save(file, data) {
  fs.writeFileSync(
    path.join(DATA_DIR, file),
    JSON.stringify(data, null, 2)
  );
}

let products = load("products.json", []);
let orders = load("orders.json", []);

let bot = null;

if (TOKEN) {
  bot = new TelegramBot(TOKEN, { polling: true });

  bot.onText(/\/start/, (msg) => {
    const id = String(msg.chat.id);

    bot.sendMessage(
      id,
      "أهلاً بك في OSAMA STORE 📱\n\nمتجر بيع وشراء وصيانة الجوالات.\n\nاستخدم الأوامر المتاحة لإدارة المتجر."
    );
  });

  bot.onText(/\/admin/, (msg) => {
    if (String(msg.chat.id) !== ADMIN_ID) return;

    bot.sendMessage(msg.chat.id,
      "لوحة إدارة OSAMA STORE\n\n" +
      "/products - عرض المنتجات\n" +
      "/orders - عرض الطلبات\n" +
      "/stats - إحصائيات المتجر"
    );
  });

  bot.onText(/\/products/, (msg) => {
    if (String(msg.chat.id) !== ADMIN_ID) return;

    bot.sendMessage(
      msg.chat.id,
      "عدد المنتجات: " + products.length
    );
  });

  bot.onText(/\/orders/, (msg) => {
    if (String(msg.chat.id) !== ADMIN_ID) return;

    bot.sendMessage(
      msg.chat.id,
      "عدد الطلبات: " + orders.length
    );
  });

  bot.onText(/\/stats/, (msg) => {
    if (String(msg.chat.id) !== ADMIN_ID) return;

    bot.sendMessage(
      msg.chat.id,
      "إحصائيات OSAMA STORE\n\n" +
      "المنتجات: " + products.length + "\n" +
      "الطلبات: " + orders.length
    );
  });
}

app.get("/api/products", (req, res) => {
  res.json(products);
});

app.get("/api/orders", (req, res) => {
  res.json(orders);
});

app.post("/api/orders", (req, res) => {
  const { name, phone, type, details } = req.body;

  if (!name || !phone || !type || !details) {
    return res.status(400).json({
      success: false,
      message: "يرجى إكمال بيانات الطلب"
    });
  }

  const order = {
    id: Date.now(),
    name,
    phone,
    type,
    details,
    status: "جديد",
    createdAt: new Date().toISOString()
  };

  orders.push(order);
  save("orders.json", orders);

  if (bot && ADMIN_ID) {
    bot.sendMessage(
      ADMIN_ID,
      "📦 طلب جديد - OSAMA STORE\n\n" +
      "رقم الطلب: " + order.id + "\n" +
      "الاسم: " + name + "\n" +
      "الهاتف: " + phone + "\n" +
      "نوع الطلب: " + type + "\n" +
      "التفاصيل: " + details
    ).catch(console.error);
  }

  res.json({
    success: true,
    message: "تم إرسال طلبك بنجاح",
    orderId: order.id
  });
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
  console.log("OSAMA STORE server running on port " + PORT);
});
