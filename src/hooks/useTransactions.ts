import { useState, useEffect } from 'react';
import { wsManager } from '@/lib/websocket';
import { apiEndpoints } from '@/lib/api';

interface Transaction {
  id: string;
  type: string;
  userId: string;
  amount?: number;
  status: string;
  timestamp: string;
  metadata?: any;
}

interface TransactionIntent {
  id: string;
  userId: string;
  businessTransactionId: string;
  intentType: string;
  status: 'PENDING' | 'CONFIRMED' | 'FAILED';
  mockTxHash: string;
  metadata: any;
  createdAt: string;
  updatedAt: string;
}

export function useTransactions(userId: string) {
  const [businessTransactions, setBusinessTransactions] = useState<Transaction[]>([]);
  const [transactionIntents, setTransactionIntents] = useState<TransactionIntent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadTransactions();
    const unsubscribe = setupWebSocketListener();
    return unsubscribe;
  }, [userId]);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      
      // Load business transactions
      const businessResponse = await apiEndpoints.user.getTransactions(userId);
      setBusinessTransactions(businessResponse.data);

      // Load transaction intents
      const intentsResponse = await apiEndpoints.user.getTransactionIntents(userId);
      setTransactionIntents(intentsResponse.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  const setupWebSocketListener = () => {
    const unsubscribe = wsManager.subscribe('TRANSACTION_UPDATE', (data: any) => {
      const { transactionIntentId, status } = data;
      
      setTransactionIntents(prev => 
        prev.map(intent => 
          intent.id === transactionIntentId 
            ? { ...intent, status, updatedAt: new Date().toISOString() }
            : intent
        )
      );

      // Reload business transactions when intent is confirmed
      if (status === 'CONFIRMED') {
        setTimeout(loadTransactions, 1000);
      }
    });

    return unsubscribe;
  };

  const submitStakeTransaction = async (poolId: string, amount: number) => {
    try {
      const response = await apiEndpoints.defi.stake(poolId, { userId, amount });
      
      const newIntent: TransactionIntent = {
        id: response.data.transactionIntentId,
        userId,
        businessTransactionId: response.data.businessTransactionId,
        intentType: 'STAKE',
        status: 'PENDING',
        mockTxHash: response.data.mockTxHash,
        metadata: { poolId, amount, type: 'stake' },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      setTransactionIntents(prev => [newIntent, ...prev]);
      return response.data;
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to submit transaction');
    }
  };

  const submitNFTPurchase = async (nftId: string, price: number, walletAddress: string) => {
    try {
      const response = await apiEndpoints.nft.buyNFT(nftId, { 
        buyer: userId, 
        price, 
        walletAddress 
      });
      
      const newIntent: TransactionIntent = {
        id: response.data.transactionIntentId,
        userId,
        businessTransactionId: response.data.businessTransactionId,
        intentType: 'TRANSFER_ITEM',
        status: 'PENDING',
        mockTxHash: response.data.mockTxHash,
        metadata: response.data.nft,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      setTransactionIntents(prev => [newIntent, ...prev]);
      return response.data;
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to purchase NFT');
    }
  };

  const submitNFTMint = async (nftData: any) => {
    try {
      const response = await apiEndpoints.nft.mintNFT(nftData);
      
      const newIntent: TransactionIntent = {
        id: response.data.transactionIntentId,
        userId,
        businessTransactionId: response.data.businessTransactionId,
        intentType: 'MINT_ITEM',
        status: 'PENDING',
        mockTxHash: response.data.mockTxHash,
        metadata: response.data.nft,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      setTransactionIntents(prev => [newIntent, ...prev]);
      return response.data;
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to mint NFT');
    }
  };

  return {
    businessTransactions,
    transactionIntents,
    loading,
    error,
    submitStakeTransaction,
    submitNFTPurchase,
    submitNFTMint,
    refetch: loadTransactions
  };
}
