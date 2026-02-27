const EventEmitter = require('events');
const crypto = require('crypto');

class MockBlockchainEventEmitter extends EventEmitter {
  constructor() {
    super();
    this.confirmationDelay = process.env.CONFIRMATION_DELAY || 3000; // 3 seconds
    this.failureRate = process.env.FAILURE_RATE || 0.1; // 10% failure rate
  }

  emitTransactionEvent(transactionIntentId, type, userId) {
    const mockTxHash = this.generateMockTxHash();
    
    // Emit event asynchronously after delay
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

    return mockTxHash;
  }

  generateMockTxHash() {
    return '0x' + crypto.randomBytes(32).toString('hex');
  }
}

module.exports = new MockBlockchainEventEmitter();
