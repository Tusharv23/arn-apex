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
  businessTransactionId: string;
  intentType: string;
  status: 'PENDING' | 'CONFIRMED' | 'FAILED';
  mockTxHash: string;
  blockNumber?: number;
  gasUsed?: string;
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
      
      const response = await apiEndpoints.user.getTransactions(userId);
      
      if (response.success && response.data) {
        const transactions = response.data.map((tx: any) => ({
          id: tx.id,
          type: tx.type,
          userId: tx.userId,
          amount: tx.amount,
          status: tx.status,
          timestamp: tx.createdAt,
          metadata: tx.metadata
        }));
        
        const intents = response.data
          .filter((tx: any) => tx.intent)
          .map((tx: any) => ({
            id: tx.intent.id,
            businessTransactionId: tx.id,
            intentType: tx.type.toUpperCase(),
            status: tx.intent.status,
            mockTxHash: tx.intent.mockTxHash,
            blockNumber: tx.intent.blockNumber,
            gasUsed: tx.intent.gasUsed,
            metadata: tx.intent.metadata || tx.metadata,
            createdAt: tx.intent.createdAt || tx.createdAt,
            updatedAt: tx.intent.updatedAt || tx.updatedAt
          }));
        
        setBusinessTransactions(transactions);
        setTransactionIntents(intents);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  const setupWebSocketListener = () => {
    // Listen for transaction status updates
    const unsubscribe1 = wsManager.subscribe('TRANSACTION_UPDATE', (data: any) => {
      console.log('📨 Received TRANSACTION_UPDATE:', data);
      const { transactionId, status } = data;
      
      setBusinessTransactions(prev => 
        prev.map(tx => 
          tx.id === transactionId 
            ? { ...tx, status, timestamp: new Date().toISOString() }
            : tx
        )
      );

      setTransactionIntents(prev => 
        prev.map(intent => 
          intent.businessTransactionId === transactionId 
            ? { ...intent, status: status === 'completed' ? 'CONFIRMED' : status === 'failed' ? 'FAILED' : intent.status, updatedAt: new Date().toISOString() }
            : intent
        )
      );
    });

    // Listen for transaction hash updates
    const unsubscribe2 = wsManager.subscribe('TRANSACTION_HASH_UPDATE', (data: any) => {
      console.log('📨 Received TRANSACTION_HASH_UPDATE:', data);
      const { transactionIntentId, mockTxHash } = data;
      
      setTransactionIntents(prev => 
        prev.map(intent => 
          intent.id === transactionIntentId 
            ? { ...intent, mockTxHash, updatedAt: new Date().toISOString() }
            : intent
        )
      );
    });

    return () => {
      unsubscribe1();
      unsubscribe2();
    };
  };

  const submitStakeTransaction = async (poolId: string, amount: number) => {
    try {
      const response = await apiEndpoints.defi.stake(poolId, { userId, amount });
      
      if (response.success) {
        const newTx: Transaction = {
          id: response.data.transactionId,
          type: 'stake',
          userId,
          amount,
          status: response.data.status,
          timestamp: new Date().toISOString(),
          metadata: { poolId, amount }
        };
        
        const newIntent: TransactionIntent = {
          id: response.data.transactionIntentId,
          businessTransactionId: response.data.transactionId,
          intentType: 'STAKE',
          status: 'PENDING',
          mockTxHash: null as any,
          metadata: { poolId, amount },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        setBusinessTransactions(prev => [newTx, ...prev]);
        setTransactionIntents(prev => [newIntent, ...prev]);
      }
      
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
        businessTransactionId: response.data.businessTransactionId,
        intentType: 'TRANSFER_ITEM',
        status: 'PENDING',
        mockTxHash: null as any,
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
        businessTransactionId: response.data.businessTransactionId,
        intentType: 'MINT_ITEM',
        status: 'PENDING',
        mockTxHash: null as any,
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

  const submitSwapTransaction = async (tokenIn: string, tokenOut: string, amountIn: number) => {
    try {
      const response = await apiEndpoints.defi.swap({
        userId,
        tokenIn,
        tokenOut,
        amountIn,
        slippage: 1
      });
      
      if (response.success) {
        const newTx: Transaction = {
          id: response.data.transactionId,
          type: 'swap',
          userId,
          amount: amountIn,
          status: response.data.status,
          timestamp: new Date().toISOString(),
          metadata: response.data.swapDetails
        };
        
        const newIntent: TransactionIntent = {
          id: response.data.transactionIntentId,
          businessTransactionId: response.data.transactionId,
          intentType: 'SWAP',
          status: 'PENDING',
          mockTxHash: null as any,
          metadata: response.data.swapDetails,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        setBusinessTransactions(prev => [newTx, ...prev]);
        setTransactionIntents(prev => [newIntent, ...prev]);
      }
      
      return response.data;
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'Failed to submit swap transaction');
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
    submitSwapTransaction,
    refetch: loadTransactions
  };
}
