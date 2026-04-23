require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const Anthropic = require('@anthropic-ai/sdk');

const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: true });
const client = new Anthropic();

// История диалогов для каждого пользователя
const conversations = {};

bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  const userText = msg.text;

  if (!userText) return;

  if (userText === '/start') {
    conversations[userId] = [];
    return bot.sendMessage(chatId,
      'Привет! Я ИИ-ассистент на базе Claude.\n\n' +
      'Просто напиши мне любой вопрос.\n' +
      '/clear — очистить историю диалога'
    );
  }

  if (userText === '/clear') {
    conversations[userId] = [];
    return bot.sendMessage(chatId, '✅ История очищена.');
  }

  if (!conversations[userId]) conversations[userId] = [];

  conversations[userId].push({ role: 'user', content: userText });

  // Показываем что бот "печатает"
  bot.sendChatAction(chatId, 'typing');

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system: 'Ты полезный ассистент. Отвечай кратко и по делу на том языке, на котором пишет пользователь.',
      messages: conversations[userId]
    });

    const reply = response.content[0].text;

    conversations[userId].push({ role: 'assistant', content: reply });

    // Держим только последние 20 сообщений
    if (conversations[userId].length > 20) {
      conversations[userId] = conversations[userId].slice(-20);
    }

    await bot.sendMessage(chatId, reply);

  } catch (error) {
    console.error('Ошибка:', error.message);
    bot.sendMessage(chatId, '❌ Произошла ошибка. Попробуй ещё раз.');
  }
});

console.log('✅ Бот запущен и ждёт сообщений...');
