const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME || 'arn_apex',
  process.env.DB_USER || 'postgres',
  process.env.DB_PASSWORD || 'password',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false
  }
);

// Import models
const BusinessTransaction = require('../models/BusinessTransaction')(sequelize);
const TransactionIntent = require('../models/TransactionIntent')(sequelize);
const BlockchainEvent = require('../models/BlockchainEvent')(sequelize);

// Define associations
BusinessTransaction.hasOne(TransactionIntent, { 
  foreignKey: 'businessTransactionId',
  as: 'intent'
});
TransactionIntent.belongsTo(BusinessTransaction, { 
  foreignKey: 'businessTransactionId',
  as: 'businessTransaction'
});
TransactionIntent.hasMany(BlockchainEvent, { foreignKey: 'transactionIntentId' });
BlockchainEvent.belongsTo(TransactionIntent, { foreignKey: 'transactionIntentId' });

module.exports = { sequelize, BusinessTransaction, TransactionIntent, BlockchainEvent };
