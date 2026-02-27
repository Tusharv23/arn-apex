module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('business_transactions', {
      id: { type: Sequelize.STRING(50), primaryKey: true },
      user_id: { type: Sequelize.STRING(50), allowNull: false },
      type: { type: Sequelize.STRING(50), allowNull: false },
      status: { 
        type: Sequelize.ENUM('pending', 'completed', 'failed'),
        defaultValue: 'pending',
        allowNull: false
      },
      amount: { type: Sequelize.DECIMAL(20, 8) },
      metadata: { type: Sequelize.JSONB },
      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW }
    });

    await queryInterface.addIndex('business_transactions', ['user_id', 'status']);
    await queryInterface.addIndex('business_transactions', ['created_at']);

    await queryInterface.addConstraint('transaction_intents', {
      fields: ['business_transaction_id'],
      type: 'foreign key',
      name: 'fk_business_transaction',
      references: {
        table: 'business_transactions',
        field: 'id'
      },
      onDelete: 'CASCADE'
    });
  },

  down: async (queryInterface) => {
    await queryInterface.removeConstraint('transaction_intents', 'fk_business_transaction');
    await queryInterface.dropTable('business_transactions');
  }
};
