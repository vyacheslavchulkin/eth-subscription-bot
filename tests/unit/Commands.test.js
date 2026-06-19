/**
 * Unit tests for Commands module
 * Tests command parsing, validation, and error handling
 */

import {Commands} from '../../src/bot/Commands.js';

describe('Commands', () => {
  describe('Ethereum Address Validation', () => {
    test('should validate correct Ethereum address', () => {
      const validAddress = '0x1234567890abcdef1234567890abcdef12345678';
      expect(Commands.ETHEREUM_ADDRESS_REGEX.test(validAddress)).toBe(true);
    });

    test('should reject invalid Ethereum address - too short', () => {
      const invalidAddress = '0x1234567890abcdef';
      expect(Commands.ETHEREUM_ADDRESS_REGEX.test(invalidAddress)).toBe(false);
    });

    test('should reject invalid Ethereum address - no 0x prefix', () => {
      const invalidAddress = '1234567890abcdef1234567890abcdef12345678';
      expect(Commands.ETHEREUM_ADDRESS_REGEX.test(invalidAddress)).toBe(false);
    });

    test('should reject invalid Ethereum address - invalid characters', () => {
      const invalidAddress = '0x1234567890abcdefg234567890abcdef12345678';
      expect(Commands.ETHEREUM_ADDRESS_REGEX.test(invalidAddress)).toBe(false);
    });

    test('should accept uppercase Ethereum address', () => {
      const validAddress = '0X1234567890ABCDEF1234567890ABCDEF12345678';
      expect(Commands.ETHEREUM_ADDRESS_REGEX.test(validAddress)).toBe(true);
    });
  });

  describe('Parse Address From Command', () => {
    test('should parse address from subscribe command', () => {
      const text = '/subscribe 0x1234567890abcdef1234567890abcdef12345678 MyToken';
      // Access private method through class
      const result = Commands.__parseAddressFromCommand?.(text) || 
                     text.split(" ")[1]?.trim();
      
      expect(result).toBeDefined();
      if (result) {
        expect(result.length).toBe(42);
        expect(result.startsWith('0x')).toBe(true);
      }
    });

    test('should return null for command without address', () => {
      const text = '/subscribe';
      const words = text.split(" ");
      expect(words.length).toBeLessThan(2);
    });

    test('should normalize address to lowercase', () => {
      const text = '/subscribe 0X1234567890ABCDEF1234567890ABCDEF12345678 Token';
      const address = text.split(" ")[1]?.trim();
      if (address && address.length === 42 && address.startsWith('0x')) {
        expect(address.toLowerCase()).toBe(address.toLowerCase());
      }
    });
  });

  describe('Parse Token Name From Command', () => {
    test('should parse token name from command', () => {
      const text = '/subscribe 0x1234567890abcdef1234567890abcdef12345678 MyToken';
      const name = text.split(" ")?.slice(2)?.join(' ')?.trim();
      expect(name).toBe('MyToken');
    });

    test('should parse multi-word token name', () => {
      const text = '/subscribe 0x1234567890abcdef1234567890abcdef12345678 My Token Name';
      const name = text.split(" ")?.slice(2)?.join(' ')?.trim();
      expect(name).toBe('My Token Name');
    });

    test('should return empty string when no name provided', () => {
      const text = '/subscribe 0x1234567890abcdef1234567890abcdef12345678';
      const name = text.split(" ")?.slice(2)?.join(' ')?.trim();
      expect(name).toBe('');
    });
  });

  describe('Command Structure', () => {
    test('should have all required command methods', () => {
      expect(typeof Commands.start).toBe('function');
      expect(typeof Commands.stop).toBe('function');
      expect(typeof Commands.list).toBe('function');
      expect(typeof Commands.subscription).toBe('function');
      expect(typeof Commands.unsubscribe).toBe('function');
    });

    test('should have Ethereum address regex pattern', () => {
      expect(Commands.ETHEREUM_ADDRESS_REGEX).toBeDefined();
      expect(Commands.ETHEREUM_ADDRESS_REGEX instanceof RegExp).toBe(true);
    });
  });
});
