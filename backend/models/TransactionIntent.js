const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const TransactionIntent = sequelize.define('TransactionIntent', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    userId: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'user_id'
    },
    businessTransactionId: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'business_transaction_id',
      references: {
        model: 'business_transactions',
        key: 'id'
      }
    },
    intentType: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'intent_type'
    },
    status: {
      type: DataTypes.ENUM('PENDING', 'CONFIRMED', 'FAILED'),
      defaultValue: 'PENDING',
      allowNull: false
    },
    mockTxHash: {
      type: DataTypes.STRING(66),
      allowNull: true,
      field: 'mock_tx_hash'
    },
    blockNumber: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'block_number'
    },
    gasUsed: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'gas_used'
    },
    metadata: {
      type: DataTypes.JSONB,
      allowNull: true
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
    tableName: 'transaction_intents',
    timestamps: true,
    indexes: [
      { fields: ['business_transaction_id'] },
      { fields: ['status'] },
      { fields: ['mock_tx_hash'] }
    ]
  });

  TransactionIntent.associate = (models) => {
    TransactionIntent.belongsTo(models.BusinessTransaction, {
      foreignKey: 'businessTransactionId',
      as: 'businessTransaction'
    });
  };

  return TransactionIntent;
};
