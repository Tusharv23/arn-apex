const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const BusinessTransaction = sequelize.define('BusinessTransaction', {
    id: {
      type: DataTypes.STRING(50),
      primaryKey: true
    },
    userId: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'user_id'
    },
    type: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('pending', 'completed', 'failed'),
      defaultValue: 'pending',
      allowNull: false
    },
    amount: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: true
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
    tableName: 'business_transactions',
    timestamps: true,
    indexes: [
      { fields: ['user_id', 'status'] },
      { fields: ['created_at'] }
    ]
  });

  BusinessTransaction.associate = (models) => {
    BusinessTransaction.hasOne(models.TransactionIntent, {
      foreignKey: 'businessTransactionId',
      as: 'intent'
    });
  };

  return BusinessTransaction;
};
