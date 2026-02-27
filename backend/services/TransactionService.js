const { BusinessTransaction, TransactionIntent, sequelize } = require('../db/postgres');
const { v4: uuidv4 } = require('uuid');

class TransactionService {
  async createTransaction({ userId, type, amount, metadata = {} }) {
    const transaction = await sequelize.transaction();
    
    try {
      const businessTxId = `tx_${Date.now()}_${userId.slice(0, 8)}`;
      
      const businessTransaction = await BusinessTransaction.create({
        id: businessTxId,
        userId,
        type,
        status: 'pending',
        amount,
        metadata
      }, { transaction });

      const transactionIntent = await TransactionIntent.create({
        id: uuidv4(),
        userId,
        businessTransactionId: businessTxId,
        intentType: this.mapTypeToIntentType(type),
        status: 'PENDING',
        metadata
      }, { transaction });

      await transaction.commit();

      return { businessTransaction, transactionIntent };
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  async getUserTransactions(userId, options = {}) {
    const { status, limit = 50, offset = 0 } = options;
    
    const where = { userId };
    if (status) where.status = status;

    return await BusinessTransaction.findAll({
      where,
      include: [{
        model: TransactionIntent,
        as: 'intent',
        attributes: ['id', 'status', 'mockTxHash']
      }],
      order: [['createdAt', 'DESC']],
      limit,
      offset
    });
  }

  mapTypeToIntentType(type) {
    const mapping = {
      'stake': 'STAKE',
      'claim_reward': 'CLAIM_REWARD',
      'mint_nft': 'MINT_ITEM',
      'buy_nft': 'TRANSFER_ITEM',
      'swap': 'SWAP',
      'add_liquidity': 'ADD_LIQUIDITY',
      'remove_liquidity': 'REMOVE_LIQUIDITY'
    };
    return mapping[type] || type.toUpperCase();
  }
}

module.exports = new TransactionService();
