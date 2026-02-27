const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const TransactionIntent = sequelize.define('TransactionIntent', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    userId: {
      type: DataTypes.STRING,
      allowNull: false
    },
    businessTransactionId: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Reference to the business transaction (tx_001, tx_002, etc.)'
    },
    intentType: {
      type: DataTypes.ENUM('STAKE', 'CLAIM_REWARD', 'MINT_ITEM', 'TRANSFER_ITEM', 'SWAP', 'ADD_LIQUIDITY', 'REMOVE_LIQUIDITY'),
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('PENDING', 'CONFIRMED', 'FAILED'),
      defaultValue: 'PENDING',
      allowNull: false
    },
    mockTxHash: {
      type: DataTypes.STRING,
      allowNull: false
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Additional data like poolId, amount, etc.'
    }
  });

  return TransactionIntent;
};
