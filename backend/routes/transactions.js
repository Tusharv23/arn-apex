const express = require('express');
const TransactionService = require('../services/TransactionService');
const { BusinessTransaction, TransactionIntent } = require('../db/postgres');
const router = express.Router();

router.get('/user/:userId/transactions', async (req, res) => {
  try {
    const { status, limit, offset } = req.query;
    
    const transactions = await TransactionService.getUserTransactions(
      req.params.userId,
      { status, limit: parseInt(limit) || 50, offset: parseInt(offset) || 0 }
    );

    res.json({
      success: true,
      data: transactions,
      count: transactions.length
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/transactions/:id', async (req, res) => {
  try {
    const transaction = await BusinessTransaction.findByPk(req.params.id, {
      include: [{
        model: TransactionIntent,
        as: 'intent',
        attributes: ['id', 'status', 'mockTxHash', 'createdAt', 'updatedAt']
      }]
    });

    if (!transaction) {
      return res.status(404).json({ success: false, error: 'Transaction not found' });
    }

    res.json({ success: true, data: transaction });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
