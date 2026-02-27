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
      field: 'transaction_intent_id',
      references: {
        model: 'transaction_intents',
        key: 'id'
      }
    },
    eventType: {
      type: DataTypes.STRING,
      allowNull: false,
      field: 'event_type'
    },
    processed: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'created_at'
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'updated_at'
    }
  }, {
    tableName: 'blockchain_events',
    timestamps: true
  });

  return BlockchainEvent;
};
