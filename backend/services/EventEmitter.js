const EventEmitter = require('events');
const crypto = require('crypto');

class MockBlockchainEventEmitter extends EventEmitter {
  constructor() {
    super();
    this.confirmationDelay = process.env.CONFIRMATION_DELAY || 3000; // 3 seconds
    this.failureRate = process.env.FAILURE_RATE || 0.1; // 10% failure rate
  }

  emitTransactionEvent(transactionIntentId, type, userId) {
    const txHashDelay = 5000; // 5 seconds to get tx_hash (blockchain accepts transaction)
    
    // First emit: Transaction hash received (blockchain accepted)
    setTimeout(() => {
      const mockTxHash = this.generateMockTxHash();
      this.emit('blockchain_event', {
        transactionIntentId,
        mockTxHash,
        eventType: 'TRANSACTION_HASH_RECEIVED',
        type,
        userId,
        timestamp: new Date().toISOString()
      });

      // Second emit: Transaction confirmed/failed (after mining)
      setTimeout(() => {
        const shouldFail = Math.random() < this.failureRate;
        const eventType = shouldFail ? 'TRANSACTION_FAILED' : 'TRANSACTION_CONFIRMED';
        
        this.emit('blockchain_event', {
          transactionIntentId,
          mockTxHash,
          eventType,
          type,
          userId,
          timestamp: new Date().toISOString()
        });
      }, this.confirmationDelay);
    }, txHashDelay);

    return null; // No immediate hash
  }

  generateMockTxHash() {
    return '0x' + crypto.randomBytes(32).toString('hex');
  }
}

module.exports = new MockBlockchainEventEmitter();
