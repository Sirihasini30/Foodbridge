const ChatHistory = require('../models/ChatHistory');
const { generateChatbotResponse, isGeminiConfigured } = require('../services/geminiService');

exports.sendChatMessage = async (req, res, next) => {
  try {
    const { message, language = 'en', lat, lng } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: 'Message cannot be empty.' });
    }

    const cleanMessage = String(message).trim();
    const safeLang = ['en', 'te', 'hi'].includes(language) ? language : 'en';

    const result = await generateChatbotResponse({
      user: req.user || null,
      message: cleanMessage,
      language: safeLang,
      lat,
      lng,
    });

    if (req.user) {
      let history = await ChatHistory.findOne({ user: req.user._id });
      if (!history) {
        history = new ChatHistory({ user: req.user._id, language: safeLang, messages: [] });
      }
      history.language = safeLang;
      history.messages.push(
        { role: 'user', content: cleanMessage, intent: result.intent },
        { role: 'assistant', content: result.reply, intent: result.intent }
      );
      if (history.messages.length > 60) {
        history.messages = history.messages.slice(-60);
      }
      await history.save();
    }

    res.json({
      reply: result.reply,
      aiConfigured: result.aiConfigured,
      intent: result.intent,
      dataContext: result.dataContext,
      language: safeLang,
    });
  } catch (err) {
    next(err);
  }
};

exports.getChatHistory = async (req, res, next) => {
  try {
    const history = await ChatHistory.findOne({ user: req.user._id });
    res.json({
      aiConfigured: isGeminiConfigured(),
      language: history?.language || req.user.preferredLanguage || 'en',
      messages: history?.messages || [],
    });
  } catch (err) {
    next(err);
  }
};

exports.clearChatHistory = async (req, res, next) => {
  try {
    await ChatHistory.findOneAndUpdate(
      { user: req.user._id },
      { $set: { messages: [] } },
      { upsert: true }
    );
    res.json({ message: 'Chat history cleared.' });
  } catch (err) {
    next(err);
  }
};

exports.getChatbotStatus = async (req, res) => {
  res.json({
    aiConfigured: isGeminiConfigured(),
    supportedLanguages: ['en', 'te', 'hi'],
  });
};
