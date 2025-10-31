const { Telegraf } = require('telegraf');
const fs = require('fs');
const path = require('path');

// === BU YERLARNI TO‘LDIR ===
const BOT_TOKEN = '8488049290:AAE3PDgW9b8616-J6y8mOXwaBoP3LjB1io0';
const ADMIN_ID = 6157195937; // Kamronning IDsi

const bot = new Telegraf(BOT_TOKEN);
const DATA_FILE = './data.json';
const VIDEO_DIR = './videos';

// Video papkasi mavjudligini tekshirish
if (!fs.existsSync(VIDEO_DIR)) fs.mkdirSync(VIDEO_DIR, { recursive: true });

// Ma’lumotlar bazasi (local fayl)
let movies = {};
if (fs.existsSync(DATA_FILE)) {
  movies = JSON.parse(fs.readFileSync(DATA_FILE));
}

// Foydalanuvchi holatini saqlash
const userState = {};

// Start buyrug‘i
bot.start((ctx) => {
  if (ctx.from.id === ADMIN_ID) {
    ctx.reply(`🎬 Tarjima UZTV Bot ga xush kelibsiz!\n\nKod orqali kinoni ko‘rish uchun: kodni yozing (masalan: 101)\n\nAgar siz admin bo‘lsangiz -> /panel`);
  } else {
    ctx.reply(`🎬 Tarjima UZTV Bot ga xush kelibsiz!\n\nKod orqali kinoni ko‘rish uchun: kodni yozing (masalan: 101)`);
  }
});

// Faqat admin uchun panel
bot.command('panel', (ctx) => {
  if (ctx.from.id !== ADMIN_ID) return;
  ctx.reply(`🎬 Admin panel:\n1️⃣ /addmovie — yangi kino qo‘shish\n2️⃣ /list — barcha kodlar`);
});

// Kino qo‘shish (faqat admin)
bot.command('addmovie', (ctx) => {
  if (ctx.from.id !== ADMIN_ID) return;
  userState[ctx.from.id] = { step: 'waiting_code' };
  ctx.reply('🎬 Kino uchun kodni kiriting:');
});

// Matnli xabarlar (kod yoki holat)
bot.on('text', (ctx) => {
  const userId = ctx.from.id;
  const text = ctx.message.text.trim();

  // Admin kod kiritmoqda
  if (userState[userId]?.step === 'waiting_code') {
    userState[userId] = { step: 'waiting_video', code: text };
    ctx.reply('🎥 Endi kino videosini yuboring (fayl formatida, masalan mp4).');
    return;
  }

  // Foydalanuvchi kod yubordi
  if (movies[text]) {
    const movie = movies[text];
    const videoPath = path.join(VIDEO_DIR, movie.file_name);
    if (fs.existsSync(videoPath)) {
      ctx.replyWithVideo({ source: videoPath }, { caption: `🎬 Kino kodi: ${text}` });
    } else {
      ctx.reply('❌ Video topilmadi. Admin bilan bog‘laning.');
    }
  } else {
    ctx.reply('❌ Bunday kod topilmadi. Iltimos, kodni to‘g‘ri kiriting.');
  }
});

// Video qabul qilish (faqat admin)
bot.on('video', async (ctx) => {
  const userId = ctx.from.id;
  if (userState[userId]?.step === 'waiting_video') {
    const code = userState[userId].code;

    // Video faylini yuklash
    const fileLink = await ctx.telegram.getFileLink(ctx.message.video.file_id);
    const fileName = `${code}.mp4`;
    const filePath = path.join(VIDEO_DIR, fileName);

    // Node-fetch bilan video saqlash
    const fetch = require('node-fetch');
    const res = await fetch(fileLink.href);
    const fileStream = fs.createWriteStream(filePath);
    await new Promise((resolve, reject) => {
      res.body.pipe(fileStream);
      res.body.on('error', reject);
      fileStream.on('finish', resolve);
    });

    movies[code] = { file_name: fileName };
    fs.writeFileSync(DATA_FILE, JSON.stringify(movies, null, 2));

    ctx.reply(`✅ Kino kodi ${code} muvaffaqiyatli Render serverga saqlandi!`);
    delete userState[userId];
  }
});

// Kino ro‘yxati (faqat admin)
bot.command('list', (ctx) => {
  if (ctx.from.id !== ADMIN_ID) return;
  const list = Object.keys(movies).length
    ? Object.keys(movies).map(k => `🎬 Kod: ${k}`).join('\n')
    : 'Hozircha hech qanday kino yo‘q.';
  ctx.reply(list);
});

bot.launch();
console.log('✅ Tarjima_UZTV bot ishga tushdi!');
