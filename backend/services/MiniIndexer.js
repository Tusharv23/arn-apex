const { TransactionIntent, BusinessTransaction, BlockchainEvent, sequelize } = require('../db/postgres');
const eventEmitter = require('./EventEmitter');
const WebSocket = require('ws');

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

    // Handle tx_hash received event
    if (eventType === 'TRANSACTION_HASH_RECEIVED') {
      try {
        const intent = await TransactionIntent.findByPk(transactionIntentId);
        if (intent) {
          await intent.update({ mockTxHash });
          this.broadcastHashUpdate(transactionIntentId, mockTxHash);
          console.log(`Transaction hash received: ${mockTxHash}`);
        }
      } catch (error) {
        console.error('Error updating tx hash:', error);
      }
      return;
    }

    // Handle confirmation/failure events
    const transaction = await sequelize.transaction();
    
    try {
      const existingEvent = await BlockchainEvent.findOne({
        where: { transactionIntentId, eventType },
        lock: true,
        transaction
      });

      if (existingEvent?.processed) {
        await transaction.rollback();
        return;
      }

      const newStatus = eventType === 'TRANSACTION_CONFIRMED' ? 'CONFIRMED' : 'FAILED';
      const businessStatus = eventType === 'TRANSACTION_CONFIRMED' ? 'completed' : 'failed';

      const intent = await TransactionIntent.findByPk(transactionIntentId, { transaction });
      if (!intent) throw new Error(`TransactionIntent ${transactionIntentId} not found`);

      await intent.update({ 
        status: newStatus,
        mockTxHash,
        updatedAt: new Date()
      }, { transaction });

      await BusinessTransaction.update(
        { 
          status: businessStatus,
          updatedAt: new Date()
        },
        { 
          where: { id: intent.businessTransactionId },
          transaction
        }
      );

      await BlockchainEvent.upsert({
        transactionIntentId,
        eventType,
        processed: true
      }, { transaction });

      await transaction.commit();

      this.broadcastTransactionUpdate(intent.businessTransactionId, businessStatus);

      console.log(`Transaction ${intent.businessTransactionId} updated to ${businessStatus}`);
    } catch (error) {
      await transaction.rollback();
      console.error('Error processing event:', error);
      throw error;
    }
  }

  broadcastTransactionUpdate(businessTransactionId, status) {
    const message = JSON.stringify({
      type: 'TRANSACTION_UPDATE',
      data: { transactionId: businessTransactionId, status }
    });

    console.log('📡 Broadcasting TRANSACTION_UPDATE:', message);

    this.wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  broadcastHashUpdate(transactionIntentId, mockTxHash) {
    const message = JSON.stringify({
      type: 'TRANSACTION_HASH_UPDATE',
      data: { transactionIntentId, mockTxHash }
    });

    console.log('📡 Broadcasting TRANSACTION_HASH_UPDATE:', message);

    this.wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }
}

module.exports = MiniIndexer;
