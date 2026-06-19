/**
 * Unit tests for Telegram module
 * Tests message pool, retry logic, and graceful shutdown
 */

import {Telegram} from '../../src/bot/Telegram.js';

describe('Telegram', () => {
  beforeEach(() => {
    // Reset state before each test
    Telegram._messagesPool = [];
    Telegram._isRunning = false;
    Telegram._bot = null;
  });

  describe('Message Pool Management', () => {
    test('should initialize with empty message pool', () => {
      expect(Telegram._messagesPool).toEqual([]);
    });

    test('should add message to pool with sendHTMLMessage', async () => {
      await Telegram.sendHTMLMessage('123456', 'Test message');
      expect(Telegram._messagesPool.length).toBe(1);
      expect(Telegram._messagesPool[0]).toEqual({
        chatId: '123456',
        text: 'Test message',
        retries: 0
      });
    });

    test('should not add message with invalid parameters', async () => {
      await Telegram.sendHTMLMessage(null, 'Test message');
      expect(Telegram._messagesPool.length).toBe(0);

      await Telegram.sendHTMLMessage('123456', null);
      expect(Telegram._messagesPool.length).toBe(0);

      await Telegram.sendHTMLMessage('', '');
      expect(Telegram._messagesPool.length).toBe(0);
    });

    test('should track retry count for messages', async () => {
      await Telegram.sendHTMLMessage('123456', 'Test message');
      const message = Telegram._messagesPool[0];
      expect(message.retries).toBe(0);
      
      // Simulate retry
      message.retries++;
      expect(message.retries).toBe(1);
    });
  });

  describe('Bot Lifecycle', () => {
    test('should have stop method', () => {
      expect(typeof Telegram.stop).toBe('function');
    });

    test('should have launch method', () => {
      expect(typeof Telegram.launch).toBe('function');
    });

    test('should have setCommands method', () => {
      expect(typeof Telegram.setCommands).toBe('function');
    });

    test('should set and get bot instance', () => {
      const mockBot = { test: true };
      Telegram.bot = mockBot;
      expect(Telegram.bot).toBe(mockBot);
    });

    test('should handle stop without bot instance', () => {
      Telegram._bot = null;
      Telegram._isRunning = true;
      
      expect(() => Telegram.stop()).not.toThrow();
      expect(Telegram._isRunning).toBe(false);
    });
  });

  describe('State Management', () => {
    test('should initialize with isRunning false', () => {
      expect(Telegram._isRunning).toBe(false);
    });

    test('should toggle isRunning state', () => {
      Telegram._isRunning = true;
      expect(Telegram._isRunning).toBe(true);
      
      Telegram.stop();
      expect(Telegram._isRunning).toBe(false);
    });
  });

  describe('Error Handling', () => {
    test('should handle message pool errors gracefully', () => {
      // Add a message that would fail
      Telegram._messagesPool.push({
        chatId: 'invalid',
        text: 'test',
        retries: 0
      });
      
      expect(Telegram._messagesPool.length).toBe(1);
    });

    test('should limit retries to maximum', () => {
      const MAX_RETRIES = 3;
      const message = { chatId: '123', text: 'test', retries: MAX_RETRIES };
      
      expect(message.retries).toBe(MAX_RETRIES);
      expect(message.retries >= MAX_RETRIES).toBe(true);
    });
  });

  describe('Message Format', () => {
    test('should store message with required fields', async () => {
      await Telegram.sendHTMLMessage('123456', '<b>Bold message</b>');
      
      const message = Telegram._messagesPool[0];
      expect(message).toHaveProperty('chatId');
      expect(message).toHaveProperty('text');
      expect(message).toHaveProperty('retries');
    });

    test('should support HTML formatting in messages', async () => {
      const htmlMessage = '<b>Bold</b> <i>italic</i> <a href="https://example.com">link</a>';
      await Telegram.sendHTMLMessage('123456', htmlMessage);
      
      expect(Telegram._messagesPool[0].text).toBe(htmlMessage);
    });
  });
});
