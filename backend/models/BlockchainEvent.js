const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const BlockchainEvent = sequelize.define('BlockchainEvent', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    transactionIntentId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'TransactionIntents',
        key: 'id'
      }
    },
    eventType: {
      type: DataTypes.STRING,
      allowNull: false
    },
    processed: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    }
  });

  return BlockchainEvent;
};
