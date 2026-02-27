const { TransactionIntent, BlockchainEvent, sequelize } = require('../db/postgres');
const eventEmitter = require('./EventEmitter');
const WebSocket = require('ws');
const { addTransaction } = require('../data/mockData');

class MiniIndexer {
  constructor(wss) {
    this.wss = wss;
    this.setupEventListeners();
  }

  setupEventListeners() {
    eventEmitter.on('blockchain_event', this.processEvent.bind(this));
  }

  async processEvent(eventData) {
    const { transactionIntentId, eventType, mockTxHash } = eventData;
    
    // Use database transaction for atomicity
    const transaction = await sequelize.transaction();
    
    try {
      // Check if event already processed (idempotency) with row-level lock
      const existingEvent = await BlockchainEvent.findOne({
        where: { transactionIntentId, eventType },
        lock: true,
        transaction
      });

      if (existingEvent && existingEvent.processed) {
        await transaction.rollback();
        console.log(`Event already processed: ${transactionIntentId}`);
        return;
      }

      // Determine new status
      const newStatus = eventType === 'TRANSACTION_CONFIRMED' ? 'CONFIRMED' : 'FAILED';

      // Get the transaction intent with metadata
      const intent = await TransactionIntent.findByPk(transactionIntentId, { transaction });
      if (!intent) {
        throw new Error(`TransactionIntent ${transactionIntentId} not found`);
      }

      // Update transaction intent status
      await TransactionIntent.update(
        { 
          status: newStatus,
          mockTxHash,
          updatedAt: new Date()
        },
        { 
          where: { id: transactionIntentId },
          transaction
        }
      );

      // Create or update blockchain event record as processed
      await BlockchainEvent.upsert({
        transactionIntentId,
        eventType,
        processed: true
      }, { transaction });

      // If confirmed, create the business transaction
      if (newStatus === 'CONFIRMED') {
        const businessTransaction = {
          id: intent.businessTransactionId || `tx_${Date.now()}`,
          type: this.mapIntentTypeToBusinessType(intent.intentType),
          userId: intent.userId,
          status: 'completed',
          ...intent.metadata
        };
        
        // Add to existing transaction system
        addTransaction(businessTransaction);
      }

      // Commit all changes atomically
      await transaction.commit();

      // Emit WebSocket update only after successful commit
      this.broadcastTransactionUpdate(transactionIntentId, newStatus);

      console.log(`TransactionIntent ${transactionIntentId} updated to ${newStatus}`);
    } catch (error) {
      // Rollback on any error
      await transaction.rollback();
      console.error('Error processing event:', error);
      
      throw error;
    }
  }

  mapIntentTypeToBusinessType(intentType) {
    const mapping = {
      'STAKE': 'stake',
      'CLAIM_REWARD': 'game_reward',
      'MINT_ITEM': 'mint_nft',
      'TRANSFER_ITEM': 'buy_nft',
      'SWAP': 'swap',
      'ADD_LIQUIDITY': 'add_liquidity',
      'REMOVE_LIQUIDITY': 'remove_liquidity'
    };
    return mapping[intentType] || intentType.toLowerCase();
  }

  broadcastTransactionUpdate(transactionIntentId, status) {
    const message = JSON.stringify({
      type: 'TRANSACTION_UPDATE',
      data: { transactionIntentId, status }
    });

    this.wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }
}

module.exports = MiniIndexer;
