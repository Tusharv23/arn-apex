import React, { useEffect, useState } from 'react';
import { transactionService } from '../../services/transactionService';

interface Transaction {
  id: string;
  type: string;
  amount: number;
  status: 'pending' | 'completed' | 'failed';
  createdAt: string;
}

interface TransactionHistoryProps {
  userId: string;
}

export const TransactionHistory: React.FC<TransactionHistoryProps> = ({ userId }) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    loadTransactions();
    
    const unsubscribe = transactionService.subscribeToUpdates((update) => {
      setTransactions(prev => 
        prev.map(tx => 
          tx.id === update.transactionId 
            ? { ...tx, status: update.status }
            : tx
        )
      );
    });

    return unsubscribe;
  }, [userId]);

  const loadTransactions = async () => {
    const result = await transactionService.getUserTransactions(userId);
    if (result.success) {
      setTransactions(result.data);
    }
  };

  return (
    <div className="transaction-history">
      <h2>Transaction History</h2>
      {transactions.map(tx => (
        <div key={tx.id} className={`transaction-item status-${tx.status}`}>
          <span>{tx.type}</span>
          <span>{tx.amount}</span>
          <span className="status">{tx.status}</span>
          <span>{new Date(tx.createdAt).toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
};
