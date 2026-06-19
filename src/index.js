import {config as dotenvConfig} from 'dotenv'
import Web3 from "web3";
import {Telegram} from "./bot/Telegram.js";
import {Telegraf} from "telegraf";
import {Web3Base} from "./subscriber/Web3Base.js";
import {Subscriber} from "./subscriber/Subscriber.js";
import {ScanAdapter} from "./adapters/ScanAdapter.js";

/**
 * Главная точка входа приложения.
 * Инициализирует все сервисы и настраивает корректное завершение работы.
 */
async function main() {
    dotenvConfig();
    
    // Проверка необходимых переменных окружения
    const requiredEnvVars = ['WEB3_NODE_URL', 'TELEGRAM_BOT_TOKEN'];
    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
    
    if (missingVars.length > 0) {
        console.error(`Отсутствуют необходимые переменные окружения: ${missingVars.join(', ')}`);
        process.exit(1);
    }
    
    // Инициализация Web3 с WebSocket провайдером
    Web3Base.web3 = new Web3(new Web3.providers.WebsocketProvider(
        process.env.WEB3_NODE_URL,
        {
            headers: {
                "Authorization": "Bearer " + process.env.WEB3_NODE_API_KEY
            },
            reconnect: {
                auto: true,
                delay: 1000,
                maxAttempts: 1000,
                onTimeout: true
            }
        }
    ));
    
    // Инициализация Telegram бота
    Telegram.bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
    
    // Инициализация адаптера Scan API
    ScanAdapter.baseUrl = process.env.SCAN_API_URL;
    ScanAdapter.apiKey = process.env.SCAN_API_KEY;
    
    // Запуск сервисов
    await Telegram.launch();
    await Subscriber.runAll();
    
    // Настройка обработчиков корректного завершения работы
    setupGracefulShutdown();
}

/**
 * Настраивает обработчики корректного завершения работы для различных сигналов и событий
 */
function setupGracefulShutdown() {
    /**
     * Выполняет корректное завершение работы всех сервисов
     * @param {string} signal - Сигнал, вызвавший завершение
     */
    const shutdown = async (signal) => {
        console.log(`\nПолучен сигнал ${signal}. Корректное завершение работы...`);
        
        try {
            // Остановка Telegram бота
            Telegram.stop();
            console.log('Telegram бот остановлен');
            
            // Остановка подписчика
            Subscriber.stop();
            console.log('Подписчик остановлен');
            
            // Отключение Web3 провайдера
            if (Web3Base.web3 && Web3Base.web3.currentProvider) {
                Web3Base.web3.currentProvider.disconnect();
                console.log('Web3 провайдер отключен');
            }
            
            console.log('Корректное завершение работы выполнено');
            process.exit(0);
        } catch (error) {
            console.error('Ошибка при завершении работы:', error);
            process.exit(1);
        }
    };

    // Обработка сигналов завершения
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
    
    // Обработка необработанных отклонений промисов
    process.on('unhandledRejection', (reason, promise) => {
        console.error('Необработанное отклонение промиса в:', promise, 'причина:', reason);
    });
    
    // Обработка неперехваченных исключений
    process.on('uncaughtException', (error) => {
        console.error('Неперехваченное исключение:', error);
        shutdown('UNCAUGHT_EXCEPTION');
    });
    
    // Принудительное завершение после таймаута
    setTimeout(() => {
        console.error('Принудительное завершение после таймаута');
        process.exit(1);
    }, 10000);
}

await main();
